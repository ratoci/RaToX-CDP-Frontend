// RTX SYNFILT · definition layer for cdp-lib, on top of the faithful SYNFILT definition (defs/synfilt.js)
// Not a CDP process: the page renders with its own JavaScript engine in a worker; no CDP program runs.
// The editors, data formats and argument list are the SYNFILT ones. The page builds the SYNFILT command
// as the faithful page does and passes it to the engine below, which reads it as CDP would.
//
// Engine (same filter as CDP8 dev/science/synfilt.c): white noise into a parallel bank of two-pole all-pole
// resonators, one per harmonic of each pitch, with r = exp(-w/2Q), poles r·e^±jw and output gain
// (1-r²)·sin(w)·amplitude; -d puts a second identical resonator in series (gain squared). Changes from CDP:
//   - Q, frequency and amplitude are read per sample (geometric interpolation between breakpoints, as CDP does
//     per 128-sample block). The Q curve is read from time 0 in the render (SYNFILT-003 does not apply).
//   - Each resonator is computed in coupled (rotation) form. With fixed values it has the same response as
//     CDP's direct form. When the frequency or Q changes, the state is rescaled by sqrt((1-r_old²)/(1-r_new²))
//     (cubed for the second stage of -d), so the level moves to the level of the new values without a spike.
//     CDP's direct form keeps the state and changes the output gain, which gives spikes of up to 30 dB or more.
//     Coefficients are recomputed every CONTROL samples and interpolated linearly.
//   - Harmonic rolloff is applied once (SYNFILT-004: CDP converts the dB value to gain twice).
//   - Harmonics at or above 0.48 × sample rate are muted (with a fade from 0.46) instead of stopping the render.
//   - Level: normalised to a 0.9 peak over the whole output (CDP measures the part before the tail), or a
//     fixed gain followed by a look-ahead peak limiter instead of CDP's permanent 0.01 % gain drop per overload.
//   - The tail is written until it stays below -96 dB, up to a set maximum, and ends with a 50 ms fade if cut.
// Noise: rand()/RAND_MAX after srand(seed), with the 64-bit LCG of the C library in cdp-wasm, so a seed gives
// the noise the cdp-wasm build of SYNFILT would use.
window.CDP_DEFS = window.CDP_DEFS || {};
(function () {
  // The synthesis engine. It runs in the render worker and is independent of CDP's program; it reads the same
  // parameters.
  function rtxSynfiltEngine() {
    const MINFILTAMP = .001, FADE_MS = 15, CONTROL = 8, MINUS96DB = .000016, NOISE_LEVEL = .9;
    const midiHz = m => 440 * Math.pow(2, (m - 69) / 12);

    // srand(seed); rand() of musl (cdp-wasm): seed = 6364136223846793005·seed + 1, value = seed >> 33.
    function muslRand(seed) {
      // 64-bit state as hi:lo 32-bit halves; srand(s) sets state = s - 1.
      let lo = (seed - 1) >>> 0, hi = seed === 0 ? 0xffffffff : 0;
      const AH = 0x5851f42d, AL = 0x4c957f2d;   // 6364136223846793005
      return () => {
        // (hi:lo) · (AH:AL) + 1 mod 2^64
        const l0 = lo & 0xffff, l1 = lo >>> 16, a0 = AL & 0xffff, a1 = AL >>> 16;
        let p0 = l0 * a0, p1 = l1 * a0 + l0 * a1 + (p0 >>> 16), p2 = l1 * a1 + Math.floor(p1 / 65536);
        let nlo = ((p1 & 0xffff) << 16 | (p0 & 0xffff)) >>> 0;
        let nhi = (p2 + Math.imul(hi, AL) + Math.imul(lo, AH)) >>> 0;
        nlo = (nlo + 1) >>> 0; if (nlo === 0) nhi = (nhi + 1) >>> 0;
        lo = nlo; hi = nhi;
        return (hi >>> 1) / 2147483647;
      };
    }

    function rows(text) {
      return text.split(/\r?\n/).map(l => l.trim()).filter(l => l && !l.startsWith(';')).map(l => l.split(/\s+/));
    }
    function level(word) {   // CDP get_level: a number, or a dB value such as -4.1dB
      const db = /d[bB]$|DB$/.test(word), v = Number(db ? word.slice(0, -2) : word);
      if (!Number.isFinite(v)) throw Error('Cannot read the value ' + word + '.');
      if (!db) return v;
      const d = Math.min(Math.max(v, -96), 0);
      return d === 0 ? 1 : Math.pow(10, d / 20);
    }
    // Breakpoint table "time value" → [[t, v], ...] (with a row at time 0 as CDP adds).
    function brk(text) {
      const r = rows(text).map(w => { if (w.length !== 2) throw Error('Each breakpoint row needs a time and a value.'); return w.map(Number); });
      if (r.some(p => !p.every(Number.isFinite))) throw Error('Breakpoint values must be numbers.');
      if (r.length && r[0][0] > 0) r.unshift([0, r[0][1]]);
      return r;
    }

    // Read a SYNFILT argument list: synfilt mode out data srate chans Q hcnt rolloff seed [-d] [-o].
    function parse(argv, tables) {
      const words = argv.slice(argv[0] === 'synfilt' ? 1 : 0);
      const mode = Number(words[0]), flags = words.filter(w => /^-[a-z]$/.test(w)), pos = words.filter(w => !/^-[a-z]$/.test(w));
      const [, , data, sr, chans, Q, hcnt, rolloff, seed] = pos;
      const table = path => { if (!(path in tables)) throw Error('Missing data file ' + path + '.'); return tables[path]; };
      let lines;
      if (mode === 1) lines = brk(table(data)).map(([t, m]) => [t, [[m, 1]]]);
      else {
        const r = rows(table(data));
        if (r.length < 2) throw Error('Enter at least two filter-bank rows.');
        const n = r[0].length;
        if (n < 3 || (n - 1) % 2) throw Error('Each filter-bank row needs a time and pitch-level pairs.');
        lines = r.map((w, i) => {
          if (w.length !== n) throw Error('Row ' + (i + 1) + ' of the filter bank has a different number of entries.');
          const t = Number(w[0]), pairs = [];
          for (let k = 1; k < n; k += 2) pairs.push([Number(w[k]), level(w[k + 1])]);
          if (!Number.isFinite(t) || pairs.some(p => !p.every(Number.isFinite))) throw Error('Row ' + (i + 1) + ' of the filter bank holds a value that is not a number.');
          return [t, pairs];
        });
        if (lines[0][0] > 0) lines.unshift([0, lines[0][1]]);
      }
      for (let i = 1; i < lines.length; i++) if (!(lines[i][0] > lines[i - 1][0])) throw Error('Data times must increase.');
      const end = lines.at(-1)[0];
      if (!(end > .03)) throw Error('The data must last longer than 0.03 s.');
      const qValue = Number(Q), q = Number.isFinite(qValue) ? [[0, qValue]] : brk(table(Q));
      return {mode, end, lines, sr: Number(sr), chans: Number(chans), q, hcnt: Number(hcnt), rolloff: Number(rolloff),
        seed: Number(seed), double: flags.includes('-d')};
    }

    // Geometric interpolation of a breakpoint list at sample times: returns a function frame → value.
    function geometricReader(points, sr) {
      const t = points.map(p => p[0] * sr), v = points.map(p => p[1]);
      let k = 0;
      return n => {   // n must not decrease between calls
        while (k < t.length - 1 && n >= t[k + 1]) k++;
        if (k >= t.length - 1 || n <= t[k]) return v[Math.min(k, v.length - 1)];
        const f = (n - t[k]) / (t[k + 1] - t[k]);
        return v[k] === v[k + 1] ? v[k] : v[k] * Math.pow(v[k + 1] / v[k], f);
      };
    }

    // spec: parse() result plus {level: 'normalise' | 'limit', gainDb, tailMax (s), structure: 'coupled' | 'direct'}.
    // opts.noise(): a uniform value in [0, 1] (default: musl rand after srand(seed)); opts.progress(done, total).
    function render(spec, opts = {}) {
      const {sr, chans, hcnt, lines} = spec, structure = spec.structure || 'coupled';
      if (![44100, 48000, 88200, 96000].includes(sr)) throw Error('Invalid sample rate.');
      if (!(chans === 1 || chans === 2)) throw Error('Use 1 or 2 output channels.');
      if (!(hcnt >= 1)) throw Error('Use at least one harmonic.');
      if (spec.q.some(p => !(p[1] > 0))) throw Error('Q must be greater than 0.');
      const rollGain = Math.pow(10, spec.rolloff / 20);
      const bands = lines[0][1].length, F = bands * hcnt;
      const body = Math.round(spec.end * sr);
      const tailMax = Math.max(0, Math.round((spec.tailMax ?? 10) * sr));
      const total = body + tailMax;
      // Per filter: frequency and amplitude breakpoints at the data times (geometric, as CDP).
      const freqAt = [], ampAt = [];
      for (let b = 0; b < bands; b++) for (let h = 1; h <= hcnt; h++) {
        const atten = Math.pow(rollGain, h - 1);
        freqAt.push(geometricReader(lines.map(([t, p]) => [t, midiHz(p[b][0]) * h]), sr));
        ampAt.push(geometricReader(lines.map(([t, p]) => [t, Math.max(p[b][1], MINFILTAMP) * atten]), sr));
      }
      const qAt = geometricReader(spec.q, sr);
      const noise = opts.noise || muslRand(spec.seed);

      // Noise source with CDP's fades: scaled so its peak is NOISE_LEVEL, 15 ms linear fade in and out.
      const raw = new Float32Array(body * chans);
      let inmax = 0;
      for (let i = 0; i < raw.length; i++) { raw[i] = noise() * 2 - 1; inmax = Math.max(inmax, Math.abs(raw[i])); }
      if (!(inmax > 0)) throw Error('No level found in the noise source.');
      const scale = inmax > NOISE_LEVEL ? NOISE_LEVEL / inmax : 1;
      const splice = Math.round(FADE_MS / 1000 * sr);
      for (let n = 0; n < body; n++) {
        let g = scale;
        if (n < splice) g *= n / splice;
        if (n >= body - splice) g *= 1 - (n - (body - splice)) / splice;
        for (let c = 0; c < chans; c++) raw[n * chans + c] *= g;
      }

      // Filter state per filter and channel: u, v (and u2, v2 for -d); direct form uses y1, y2 (d1, d2).
      const S = new Float64Array(F * chans * 4);
      // Coefficients at the start and end of the current control block.
      const R0 = new Float64Array(F), C0 = new Float64Array(F), N0 = new Float64Array(F), G0 = new Float64Array(F);
      const R1 = new Float64Array(F), C1 = new Float64Array(F), N1 = new Float64Array(F), G1 = new Float64Array(F);
      // Coefficients of all filters at sample n.
      const coeffs = (n, R, C, N, G) => {
        const Q = qAt(n);
        for (let f = 0; f < F; f++) {
          const hz = freqAt[f](n), w = 2 * Math.PI * hz / sr, r = Math.exp(-w / (2 * Q));
          let a = ampAt[f](n);
          const nyq = hz / sr;
          if (nyq >= .48) a = 0; else if (nyq > .46) a *= (.48 - nyq) / .02;
          const g = 1 - r * r;
          R[f] = r; C[f] = Math.cos(w); N[f] = Math.sin(w);
          G[f] = a * (spec.double ? g * g : g) * (structure === 'direct' ? (spec.double ? N[f] * N[f] : N[f]) : 1);
        }
      };
      const out = new Float64Array(total * chans);
      coeffs(0, R1, C1, N1, G1);
      let bodyPeak = 0, end = total, quiet = 0, gainEst = 1;
      const block = 256;
      for (let n0 = 0; n0 < total; n0 += CONTROL) {
        R0.set(R1); C0.set(C1); N0.set(N1); G0.set(G1);
        const n1 = Math.min(n0 + CONTROL, total);
        coeffs(Math.min(n1, body), R1, C1, N1, G1);
        const len = n1 - n0;
        for (let f = 0; f < F; f++) {
          const dr = (R1[f] - R0[f]) / CONTROL, dc = (C1[f] - C0[f]) / CONTROL, dn = (N1[f] - N0[f]) / CONTROL, dg = (G1[f] - G0[f]) / CONTROL;
          for (let c = 0; c < chans; c++) {
            const s = (f * chans + c) * 4;
            let p = S[s], q = S[s + 1], p2 = S[s + 2], q2 = S[s + 3];
            let r = R0[f], co = C0[f], si = N0[f], g = G0[f], m = 1 - r * r;
            for (let k = 0; k < len; k++) {
              const n = n0 + k, x = n < body ? raw[n * chans + c] : 0;
              let y;
              if (structure === 'direct') {   // CDP: y = x + a·y1 + b·y2, a = 2r·cos w, b = -r²
                y = x + 2 * r * co * p - r * r * q; q = p; p = y;
                if (spec.double) { y = y + 2 * r * co * p2 - r * r * q2; q2 = p2; p2 = y; }
              } else {                        // coupled form: (u, v) rotated by w and scaled by r each sample
                if (dr !== 0) {               // keep the stored energy at the level of the new bandwidth
                  const m1 = 1 - r * r, k1 = Math.sqrt(m / m1); m = m1;
                  p *= k1; q *= k1; if (spec.double) { const k2 = k1 * k1 * k1; p2 *= k2; q2 *= k2; }
                }
                const u = x + r * (co * p - si * q), v = r * (si * p + co * q);
                p = u; q = v; y = si * u + co * v;           // = sin(w) · direct-form output
                if (spec.double) {
                  const u2 = y + r * (co * p2 - si * q2), v2 = r * (si * p2 + co * q2);
                  p2 = u2; q2 = v2; y = si * u2 + co * v2;   // = sin²(w) · direct-form output of two stages
                }
              }
              out[n * chans + c] += g * y;
              r += dr; co += dc; si += dn; g += dg;
            }
            S[s] = p; S[s + 1] = q; S[s + 2] = p2; S[s + 3] = q2;
          }
        }
        for (let n = n0; n < n1; n++) for (let c = 0; c < chans; c++) {
          const v = Math.abs(out[n * chans + c]);
          if (n < body) bodyPeak = Math.max(bodyPeak, v);
        }
        if (n1 >= body && n0 < body) gainEst = bodyPeak > 0 ? NOISE_LEVEL * inmax / bodyPeak : 1;
        // Tail: stop once a whole 256-frame block stays below -96 dB at the expected output level.
        if (n0 >= body) {
          let peak = 0; for (let i = n0 * chans; i < n1 * chans; i++) peak = Math.max(peak, Math.abs(out[i]));
          const ref = spec.level === 'limit' ? Math.pow(10, (spec.gainDb || 0) / 20) : gainEst;
          quiet = peak * ref < MINUS96DB ? quiet + len : 0;
          if (quiet >= block) { end = n1; break; }
        }
        if (opts.progress && (n0 / CONTROL) % 4096 === 0) opts.progress(Math.min(n1, total), total);
      }
      // Trim trailing silence; fade the last 50 ms when the tail was cut at its maximum.
      const cut = end === total && tailMax > 0 && quiet < block;
      let last = end;
      while (last > body && Array.from({length: chans}, (_, c) => Math.abs(out[(last - 1) * chans + c])).every(v => v * (spec.level === 'limit' ? 1 : gainEst) < MINUS96DB)) last--;
      const y = out.subarray(0, last * chans);
      if (cut) { const L = Math.min(Math.round(.05 * sr), last - body); for (let i = 0; i < L; i++) for (let c = 0; c < chans; c++) y[(last - L + i) * chans + c] *= 1 - (i + 1) / L; }

      let gain, limited = 0;
      if (spec.level === 'limit') {
        gain = Math.pow(10, (spec.gainDb || 0) / 20);
        for (let i = 0; i < y.length; i++) y[i] *= gain;
        limited = limit(y, chans, sr);
      } else {
        let peak = 0; for (let i = 0; i < y.length; i++) peak = Math.max(peak, Math.abs(y[i]));
        if (!(peak > 0)) throw Error('No level found in the output.');
        gain = NOISE_LEVEL * inmax / peak;
        for (let i = 0; i < y.length; i++) y[i] *= gain;
      }
      return {samples: Float32Array.from(y), chans, sr, frames: last, body, tailCut: cut, gain, limited, filters: F, bodyPeak: bodyPeak * gain};
    }

    // Look-ahead peak limiter: ceiling 0.98, 5 ms look-ahead, 100 ms release. Returns the number of frames reduced.
    function limit(y, chans, sr, ceiling = .98) {
      const frames = y.length / chans, L = Math.max(1, Math.round(.005 * sr)), rel = 1 - Math.exp(-1 / (.1 * sr));
      const need = new Float64Array(frames);
      for (let n = 0; n < frames; n++) { let p = 0; for (let c = 0; c < chans; c++) p = Math.max(p, Math.abs(y[n * chans + c])); need[n] = p > ceiling ? ceiling / p : 1; }
      // Minimum of the next L frames, then the mean of the last L of those minima: never above need[n].
      const minAhead = new Float64Array(frames), dq = [];
      for (let n = frames - 1; n >= 0; n--) {
        while (dq.length && need[dq.at(-1)] >= need[n]) dq.pop();
        dq.push(n); while (dq[0] > n + L) dq.shift();
        minAhead[n] = need[dq[0]];
      }
      let sum = 0, env = 1, count = 0;
      for (let n = 0; n < frames; n++) {
        sum += minAhead[n]; if (n >= L) sum -= minAhead[n - L];
        const smooth = sum / Math.min(n + 1, L);
        env = Math.min(smooth, env + (1 - env) * rel);
        if (env < 1) { count++; for (let c = 0; c < chans; c++) y[n * chans + c] *= env; }
      }
      return count;
    }

    function wav(samples, chans, sr) {   // 32-bit float WAV
      const data = samples.length * 4, b = new ArrayBuffer(44 + data), v = new DataView(b);
      const s = (o, t) => { for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); };
      s(0, 'RIFF'); v.setUint32(4, 36 + data, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 3, true);
      v.setUint16(22, chans, true); v.setUint32(24, sr, true); v.setUint32(28, sr * chans * 4, true); v.setUint16(32, chans * 4, true);
      v.setUint16(34, 32, true); s(36, 'data'); v.setUint32(40, data, true);
      new Float32Array(b, 44).set(samples);
      return new Uint8Array(b);
    }
    return {parse, render, limit, wav, muslRand};
  }
  window.RTX_SYNFILT_ENGINE = rtxSynfiltEngine;

  const workerCode = 'function (CUSTOM) { const E = (' + rtxSynfiltEngine + ')();\n' +
    'CUSTOM.rtxSynfilt = data => { const spec = {...E.parse(data.argv, data.tables), ...data.rtx};\n' +
    '  const r = E.render(spec, {progress: (done, total) => self.postMessage({progress: Math.round(done / spec.sr * 10) / 10 + " s", total: Math.round(total / spec.sr * 10) / 10 + " s"})});\n' +
    '  return {outs: [{name: "out.wav", bytes: E.wav(r.samples, r.chans, r.sr)}], info: {frames: r.frames, body: r.body, tailCut: r.tailCut, gain: r.gain, limited: r.limited, filters: r.filters, sr: r.sr}}; }; }';

  // ------------------------------------------------------------ MODULE: render job (replaces the native script)
  CDP.modules.rtxSynfiltRender = function (ctx) {
    const {cdpNumber} = CDP.util;
    // The settings that exist on the RTX page only.
    const rtx = () => {
      const s = ctx.state;
      return {level: s.level === 1 ? 'limit' : 'normalise', gainDb: Number(s.gain) || 0, tailMax: Number(s.tailMax), structure: s.structure === 1 ? 'direct' : 'coupled'};
    };
    return {
      // The render job. The SYNFILT command is shown and read as data.
      renderJob() {
        const {argv, tables} = ctx.command(), settings = rtx();
        return {argv, tables, message: {custom: 'rtxSynfilt', argv, tables, rtx: settings},
          commandText: 'RTX Synfilt · rendered in the page, no CDP program. SYNFILT command read by the engine:\nsynfilt ' + argv.join(' ') +
            '\nlevel ' + settings.level + (settings.level === 'limit' ? ' ' + cdpNumber(settings.gainDb) + ' dB' : '') + ' · tail max ' + cdpNumber(settings.tailMax) + ' s · ' + settings.structure + ' form'};
      },
      // Status text from the engine's report.
      rendered(data) {
        const i = data.info; if (!i) return;
        const s = v => Number((v / i.sr).toFixed(3)) + ' s';
        return 'Rendered · ' + s(i.frames) + ' (data ' + s(i.body) + ', tail ' + s(i.frames - i.body) + (i.tailCut ? ', cut at the maximum' : '') + ') · ' +
          i.filters + (i.filters === 1 ? ' filter' : ' filters') + ' · gain ' + (20 * Math.log10(i.gain)).toFixed(1) + ' dB' + (i.limited ? ' · limiter active on ' + s(i.limited) : '');
      }
    };
  };

  // ------------------------------------------------------------ the faithful definition, changed for RTX Synfilt
  window.SYNFILT_RTX = def => {
    const params = def.params.filter(p => p.id !== 'overflow').map(p => p.id === 'Q' ? {...p, desc: 'Filter Q, read per sample'} : p);
    const at = params.findIndex(p => p.id === 'double') + 1;
    params.splice(at, 0,
      {id: 'level', type: 'choice', desc: 'Output level', label: 'Output level (normalise to peak 0.9 as CDP, or fixed gain with limiter)', options: ['Normalise', 'Fixed gain + limiter'], init: 0},
      {id: 'gain', type: 'number', desc: 'Fixed gain', unit: 'dB', range: [-48, 48], init: 0, activeWhen: s => s.level === 1},
      {id: 'tailMax', type: 'number', desc: 'Maximum tail', unit: 's', range: [0, 60], init: 10, note: 'the tail ends earlier when it falls below -96 dB'},
      {id: 'structure', type: 'choice', desc: 'Resonator form', label: 'Resonator form (coupled: no level spikes when values change; direct: as CDP)', options: ['Coupled', 'Direct (as CDP)'], init: 0});
    return {...def, title: 'RTX SYNFILT', noCDP: true, textResult: false, workerCode, engine: [],
      downloadSuffix: 'rtx-synfilt', argv: def.argv.filter(a => a !== 'overflow'), params,
      paths: {...def.paths, group: 'RTX Processes', cdp: 'Time domain › SYNTH › SYNFILT, rendered by the page’s own filter', commandHTML: 'Not a CDP process · <code>synfilt synfilt</code> arguments, rendered in the page'},
      logNote: 'RTX Synfilt runs no CDP program. The log shows the SYNFILT command that the page’s engine reads.',
      intro: 'RTX Synfilt is not a CDP process. It uses the SYNFILT editors and data, and renders them in the page with the same resonator bank as CDP SYNFILT, filtering white noise. The Q curve is read per sample, filter values change smoothly between breakpoints, and the level is normalised or limited instead of reduced at each overload.',
      modules: [...def.modules.filter(m => !['synfiltQFault', 'synfiltScript', 'textResult'].includes(m.use)), {use: 'rtxSynfiltRender'}],
      notes: [
        {id: 'RTX', text: 'Same filter as CDP SYNFILT: white noise into a parallel bank of two-pole resonators, one per harmonic of each pitch, r = exp(-w/2Q), output gain (1-r²)·sin(w)·level; Double filtering puts a second identical resonator in series. With fixed values it matches a CDP render of the same noise (checked against a desktop build of synfilt.c, tests/rtxsynfilt.js).'},
        {id: 'RTX', text: 'Q, pitch and level are read per sample, with geometric interpolation between breakpoints. CDP steps them every 128 samples. Coefficients are recomputed every 8 samples and interpolated in between.'},
        {id: 'SYNFILT-003', text: 'Fixed here: the Q curve is read from time 0 in the render. CDP carries the Q table position through its level analysis passes, so the final pass starts with a late Q value.'},
        {id: 'SYNFILT-004', text: 'Fixed here: Harmonic rolloff is applied once. CDP converts the dB value to a gain factor twice, so every harmonic above the first is 0 to 1 dB louder than the one below it, whatever rolloff is set.'},
        {id: 'SYNFILT-005, -006', text: 'Fixed here: the noise always has a 15 ms fade in and out, and the whole data duration is rendered at full level. CDP skips the end fade and starts 2 to 3 times too loud when the data fits in one 262144-sample buffer, and can fade such a file away from its start.'},
        {id: 'RTX', text: 'Coupled resonator form (default): the resonator state is rotated by w and scaled by r each sample. With fixed values the output equals CDP’s direct form. When the pitch or Q changes, the stored state is rescaled to the bandwidth of the new values, so the level moves to its new value without a spike. CDP keeps the state and changes the output gain, so an abrupt change from high to low Q or from low to high pitch gives a level spike (measured up to 48 dB above the held level). Direct (as CDP) uses CDP’s y = x + a·y1 + b·y2, with values read per sample, for comparison.'},
        {id: 'RTX', text: 'Output level: Normalise scales the whole output, tail included, to a peak of 0.9 times the noise peak, as CDP does for the part before the tail. Fixed gain applies the set gain and a look-ahead peak limiter (ceiling 0.98, 5 ms look-ahead, 100 ms release). CDP instead lowers its gain by 0.01 % at every overload and keeps it lowered.'},
        {id: 'RTX', text: 'The noise has CDP’s 15 ms fades at the start and end. The tail is written until it stays below -96 dB for 256 samples, up to Maximum tail; if it is cut there, the last 50 ms fade out. Harmonics at or above 0.48 × sample rate are muted (fading from 0.46) instead of stopping the render. Output is 32-bit float.'},
        {id: 'RTX', text: 'Noise: rand()/RAND_MAX after srand(seed), using the random generator of the cdp-wasm C library, so a seed gives the same noise as a cdp-wasm build of SYNFILT. A desktop CDP build uses its own system generator.'}]
    };
  };
})();
