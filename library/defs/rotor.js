// ROTOR · definition for cdp-lib
// CDP: rotor rotor 1 infile outfile env cnt minp maxp step prot trot phas dur gstp [-ddove] [-s]
//      rotor rotor 2|3 infile outfile env cnt minp maxp step prot trot phas dur [-ddove] [-s]
// Native names, flags and engine-accepted ranges come from rotor.c (CDP8 dev/science/rotor.c), probed with cdp-wasm 0.7.0.
// Ported from the single-file Rotor editor: wave-table region, event envelope, event prediction.
// The output-time curves use the library curve editor (minp and maxp both offer the Monophonic roll).
(function () {
  const {$, clamp, el, line, surface} = CDP.util;
  const fmt = (x, places = 4) => Number(x.toFixed(places)).toString(), seconds = x => fmt(x, 4) + ' s';
  const mtoh = m => 8.175798915643707 * Math.pow(2, m / 12);
  const blobURL = (parts, type) => URL.createObjectURL(new Blob(parts, {type}));
  function download(name, content, type) { const a = el('a', {href: blobURL([content], type), download: name}); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }
  // Number as text without an exponent, which CDP cannot read.
  function cdpText(value) {
    if (!Number.isFinite(value)) throw Error('CDP needs a finite numeric value.');
    const text = String(value); if (!text.includes('e')) return text;
    return value.toFixed(12).replace(/0+$/, '').replace(/\.$/, '');
  }
  window.ROTOR_TEXT = cdpText;
  // A mono 32-bit float WAV from samples.
  function floatWave(samples, rate) {
    const n = samples.length, buf = new ArrayBuffer(44 + n * 4), v = new DataView(buf), put = (p, s) => { for (let i = 0; i < 4; i++) v.setUint8(p + i, s.charCodeAt(i)); };
    put(0, 'RIFF'); v.setUint32(4, 36 + n * 4, true); put(8, 'WAVE'); put(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 3, true); v.setUint16(22, 1, true);
    v.setUint32(24, rate, true); v.setUint32(28, rate * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 32, true); put(36, 'data'); v.setUint32(40, n * 4, true);
    for (let i = 0; i < n; i++) v.setFloat32(44 + i * 4, samples[i], true);
    return new Uint8Array(buf);
  }

  // JS port of CDP8 dev/science/rotor.c (event schedule). Curves: {rows:[[t,v],...]} or number, on the output clock.
  function rotorCurveAt(c, t) { if (typeof c === 'number') return c; const r = c.rows; if (t <= r[0][0]) return r[0][1];
    for (let i = 1; i < r.length; i++) { if (t <= r[i][0]) { const [t0, v0] = r[i - 1], [t1, v1] = r[i]; return t1 === t0 ? v1 : v0 + (v1 - v0) * (t - t0) / (t1 - t0); } } return r[r.length - 1][1]; }
  function rotorSchedule(p) {
    // p: {mode(1-3), cnt, pmin, pmax, step, pcyc, tcyc, phas, dur, gstp, stereo, phaseBug}
    const TWOPI = 2 * Math.PI, PI = Math.PI, ev = [], sets = [];
    const ri = v => Math.round(v);
    const notecnt = p.cnt, stepcnt = notecnt - 1, duration = p.dur;
    let total_time = 0, line_angle = 0, pitch_orient = 1;
    let p_line_angle = (p.phaseBug ? 0 : p.phas) * TWOPI;
    let tsets = ri(rotorCurveAt(p.tcyc, 0)); let drot = TWOPI * (1 / tsets);
    let prot = TWOPI * (1 / ri(rotorCurveAt(p.pcyc, 0)));
    let pmax = rotorCurveAt(p.pmax, 0), pmin = rotorCurveAt(p.pmin, 0);
    let maxrange = pmax - pmin, centre = pmin + maxrange / 2;
    let maxtime = rotorCurveAt(p.step, 0);
    let setno = 0; const maxEvents = p.maxEvents || Infinity;
    while (total_time < duration) {
      for (let m = 0; m < tsets; m++) {
        if (ev.length >= maxEvents) return {events: ev, sets, hang: false, capped: true};
        let local = 0; const timestep = Math.abs(maxtime * Math.cos(line_angle));
        const pitchrange = maxrange * Math.sin(p_line_angle);
        let half = pitchrange / 2; half *= pitch_orient; const rangebot = centre - half;
        const set = {t: total_time, step: timestep, angle: line_angle, pangle: p_line_angle, orient: pitch_orient, range: pitchrange, n0: ev.length};
        let n;
        for (n = 0; n <= stepcnt; n++) {
          const pos = n / stepcnt; let pitch = pos * pitchrange; pitch *= pitch_orient; pitch += rangebot;
          let pan = null;
          if (p.stereo) { let q = pos * 2 - 1; q *= Math.cos(line_angle); const rel = Math.abs(q); const rd = Math.SQRT2 / Math.sqrt(1 + rel * rel); const tt = (q + 1) / 2; pan = [(1 - tt) * rd, tt * rd, q]; }
          ev.push({t: total_time + local, pitch, pan, set: setno, idx: n});
          if (n < stepcnt) local += timestep;
        }
        set.n1 = ev.length; sets.push(set); setno++;
        p_line_angle += prot;
        if (p_line_angle >= TWOPI) { prot = TWOPI * (1 / ri(rotorCurveAt(p.pcyc, total_time))); p_line_angle -= TWOPI; pitch_orient = -pitch_orient; }
        pitch_orient = (p_line_angle < PI / 2 || p_line_angle >= 3 * PI / 2) ? 1 : -1;
        pmin = rotorCurveAt(p.pmin, total_time); pmax = rotorCurveAt(p.pmax, total_time); maxrange = pmax - pmin; centre = pmin + maxrange / 2;
        maxtime = rotorCurveAt(p.step, total_time);
        drot = TWOPI * (1 / ri(rotorCurveAt(p.tcyc, total_time)));
        if ((line_angle += drot) >= TWOPI) line_angle -= TWOPI;
        const before = total_time;
        if (p.mode === 1) total_time += rotorCurveAt(p.gstp, total_time);
        else if (p.mode === 2) total_time += local + timestep;
        else total_time += local;
        if (total_time === before && maxtime === 0) return {events: ev, sets, hang: true, hangAt: total_time};
        if (total_time >= duration) break;
      }
      tsets = ri(rotorCurveAt(p.tcyc, total_time));
    }
    return {events: ev, sets, hang: false, capped: false};
  }

  // MODULE: Rotor editor. The wave table, the event envelope and the predicted score.
  CDP.modules.rotorTable = function (ctx) {
    const state = ctx.state;
    let model = null, modelKey = '', regionDrag = null, lastSource = null;
    const source = () => ctx.source, TL = () => ctx.curves;

    // Wave table. rotor.c reads the whole input file as one cycle. The editor can send a region instead.
    const region = {use: false, start: 0, length: 1024, snap: true};
    function risingZero(s, i) {   // nearest index k with s[k-1] < 0 <= s[k]
      const n = s.length;
      for (let r = 0; r < n; r++) { for (const k of [i - r, i + r]) if (k > 0 && k < n && s[k - 1] < 0 && s[k] >= 0) return k; if (i - r <= 0 && i + r >= n) break; }
      return i;
    }
    // Moves the region to rising zero crossings, so that the cycle joins without a click.
    function snapRegion() {
      if (!source() || !region.snap) return;
      const s = source().samples, a = risingZero(s, region.start); let b = risingZero(s, region.start + region.length);
      if (b <= a + 1) { b = a; for (let k = a + 2; k < s.length; k++) if (s[k - 1] < 0 && s[k] >= 0) { b = k; break; } }
      if (b > a + 1) { region.start = a; region.length = b - a; }
    }
    function tableSamples() { if (!source()) return null; if (!region.use) return source().samples; return source().samples.subarray(region.start, region.start + region.length); }
    function tableBytes() { if (!region.use) return source().bytes; return floatWave(tableSamples(), source().rate); }
    // Checks that the region lies inside the file.
    function regionProblem() {
      if (!region.use || !source()) return '';
      const n = source().samples.length;
      if (!Number.isInteger(region.start) || !Number.isInteger(region.length) || region.start < 0 || region.length < 2 || region.start + region.length > n)
        return 'The table region must lie inside the file: start 0–' + (n - 2) + ', length 2 frames or more.';
      return '';
    }
    // Shows the region in its fields.
    function syncRegion() {
      $('useRegion').checked = region.use; $('regionStart').value = region.start; $('regionLength').value = region.length; $('regionSnap').checked = region.snap;
      for (const id of ['regionStart', 'regionLength', 'regionSnap']) $(id).disabled = !region.use || !source();
      $('useRegion').disabled = !source();
    }
    function regionChanged() { syncRegion(); modelKey = ''; ctx.markChanged(); ctx.redrawSource(); ctx.update(); }
    function sourceFrame(e) { const b = $('source').getBoundingClientRect(); return Math.round(clamp((e.clientX - b.left) / b.width, 0, 1) * source().samples.length); }
    // Two consecutive cycles as rotor.c reads them: dovetails applied, then the 0 it appends after the last sample.
    function drawTable() {
      const box = surface('table'); if (!box) return; const {ctx: c, w, h} = box;
      c.fillStyle = '#e9ece2'; c.fillRect(0, 0, w, h); line(c, 0, h / 2, w, h / 2, '#cfd5c8');
      const s = tableSamples();
      if (!s) { $('tableread').textContent = ''; return; }
      const n = s.length, t = new Float32Array(n + 1); t.set(s);
      const dc = Math.round((state.dove || 0) * .001 * source().rate);
      if (dc > 0 && dc * 2 < n) { for (let i = 0; i < dc; i++) t[i] *= i / dc; for (let i = n - 1, m = 0; m < dc; i--, m++) t[i] *= m / dc; }
      t[n] = 0;
      let peak = 0; for (const v of t) peak = Math.max(peak, Math.abs(v)); const g = peak > 0 ? .44 / peak : 1;
      const span = 2 * n, y = v => h * (.5 - v * g);
      c.strokeStyle = '#315e91'; c.lineWidth = 1.3; c.beginPath();
      for (let x = 0; x < w; x++) {
        const a = x / w * span, b = (x + 1) / w * span;
        if (b - a <= 2) { const k = Math.floor(a) % n, f = a - Math.floor(a), v = t[k] + (t[k + 1] - t[k]) * f; x ? c.lineTo(x, y(v)) : c.moveTo(x, y(v)); }
        else { let lo = Infinity, hi = -Infinity; for (let i = Math.floor(a); i < Math.ceil(b); i++) { const v = t[i % n]; lo = Math.min(lo, v); hi = Math.max(hi, v); } c.moveTo(x, y(hi)); c.lineTo(x, y(lo) + .6); }
      }
      c.stroke(); line(c, w / 2, 0, w / 2, h, '#a34728', 1);
      c.fillStyle = '#50625b'; c.font = '10px ui-monospace,monospace'; c.fillText('cycle 1', 4, 11); c.fillText('cycle 2 · wrap', w / 2 + 4, 11);
      tableReadout(n);
    }
    // Text about the table: its length and the pitches at which it is read.
    function tableReadout(n) {
      const ms = n / source().rate * 1000;
      let text = 'Table: ' + n + ' frames (' + fmt(ms, 3) + ' ms), read as one cycle.';
      if (TL()) {
        const lo = TL().valueAt('pmin', 0), hi = TL().valueAt('pmax', 0), a = Math.min(lo, hi), b = Math.max(lo, hi);
        text += ' At 0 s: ' + fmt(mtoh(a), 2) + ' Hz at MIDI ' + fmt(a, 2) + (b > a ? ' to ' + fmt(mtoh(b), 2) + ' Hz at MIDI ' + fmt(b, 2) : '') + '.';
        const sa = n / source().rate * mtoh(a), sb = n / source().rate * mtoh(b);
        if (ms > 50) text += ' Recorded content in the table plays ×' + fmt(sa, 1) + (b > a ? '–×' + fmt(sb, 1) : '') + ' faster than the file, which turns it into buzz or noise.';
      }
      $('tableread').textContent = text;
    }
    // Built-in single cycles. 2048 frames at 48 kHz.
    function builtIn(shape) {
      const N = 2048, s = new Float32Array(N);
      for (let i = 0; i < N; i++) {
        const x = i / N;
        s[i] = shape === 'sine' ? Math.sin(2 * Math.PI * x) : shape === 'triangle' ? (x < .25 ? 4 * x : x < .75 ? 2 - 4 * x : 4 * x - 4) : shape === 'saw' ? ((x + .5) % 1) * 2 - 1 : shape === 'square' ? (i === 0 ? 0 : x < .5 ? 1 : -1) : (i === 0 ? 0 : x < .25 ? 1 : -1 / 3);
        s[i] *= .9;
      }
      return floatWave(s, 48000);
    }

    // Event envelope (env). Time 0 first, times rising, levels 0–1, at least two points.
    let env = [{t: 0, v: 0}, {t: .005, v: 1}, {t: .1, v: .4}, {t: .3, v: 0}], envSel = null, envDragging = null;
    const envLength = () => env[env.length - 1].t;
    const ENV_PAD = 10;
    function envXY(n, w, h) { return [n.t / envLength() * (w - 12) + 6, h - ENV_PAD - n.v * (h - 2 * ENV_PAD)]; }
    // Draws the event envelope.
    function drawEnv() {
      const box = surface('env'); if (!box) return; const {ctx: c, w, h} = box, L = envLength();
      c.fillStyle = '#e9ece2'; c.fillRect(0, 0, w, h);
      for (const q of [0, .5, 1]) line(c, 0, ENV_PAD + q * (h - 2 * ENV_PAD), w, ENV_PAD + q * (h - 2 * ENV_PAD), '#d6dbcf');
      let step = Math.pow(10, Math.floor(Math.log10(L / 4))); if (L / step > 10) step *= 2; if (L / step > 10) step *= 2.5;
      c.font = '10px ui-monospace,monospace'; c.fillStyle = '#50605c';
      for (let t = 0; t <= L + 1e-12; t += step) { const x = t / L * (w - 12) + 6; line(c, x, h - 7, x, h, '#9aa59a'); if (x < w - 40) c.fillText(fmt(t, 4), x + 2, h - 9); }
      c.fillText('1', 2, ENV_PAD + 3); c.fillText('0', 2, h - ENV_PAD - 2);
      c.strokeStyle = '#ad502a'; c.lineWidth = 2.2; c.beginPath();
      env.forEach((n, i) => { const [x, y] = envXY(n, w, h); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke();
      c.fillStyle = 'rgba(173,80,42,.12)'; c.beginPath(); env.forEach((n, i) => { const [x, y] = envXY(n, w, h); i ? c.lineTo(x, y) : c.moveTo(x, y); });
      c.lineTo(w - 6, h - ENV_PAD); c.lineTo(6, h - ENV_PAD); c.fill();
      for (const n of env) { const [x, y] = envXY(n, w, h); c.fillStyle = '#ad502a'; c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill(); if (n === envSel) { c.strokeStyle = '#172d31'; c.lineWidth = 1.5; c.stroke(); } }
    }
    // Shows the selected envelope point in its fields.
    function syncEnv() {
      $('envDur').value = fmt(envLength(), 6);
      const i = env.indexOf(envSel);
      $('envV').disabled = !envSel; $('envDel').disabled = !envSel || i === 0 || i === env.length - 1;
      $('envT').disabled = !envSel || i === 0 || i === env.length - 1;
      if (envSel) { if (document.activeElement !== $('envT')) $('envT').value = fmt(envSel.t, 6); if (document.activeElement !== $('envV')) $('envV').value = fmt(envSel.v, 4); }
      else $('envT').value = $('envV').value = '';
      drawEnv();
    }
    function envChanged() { syncEnv(); modelKey = ''; ctx.markChanged(); ctx.update(); }
    function envPointer(e) { const b = $('env').getBoundingClientRect(), w = b.width, h = b.height; return {px: e.clientX - b.left, py: e.clientY - b.top, w, h, t: clamp((e.clientX - b.left - 6) / (w - 12), 0, 1) * envLength(), v: clamp(1 - (e.clientY - b.top - ENV_PAD) / (h - 2 * ENV_PAD), 0, 1)}; }
    // Moves an envelope point; the two ends keep their times.
    function moveEnvPoint(n, t, v) {
      const i = env.indexOf(n); n.v = Math.round(v * 1e4) / 1e4;
      if (i > 0 && i < env.length - 1) n.t = clamp(t, env[i - 1].t + 1e-5, env[i + 1].t - 1e-5);
    }
    // Envelope presets, scaled to the event length.
    function envShape(kind, L) {
      const f = Math.min(.005, L / 4);
      const rel = {pluck: [[0, 0], [Math.min(.003, L / 10) / L, 1], [1, 0]], bell: [[0, 0], [Math.min(.005, L / 10) / L, 1], [.33, .4], [1, 0]], swell: [[0, 0], [.75, 1], [1, 0]], even: [[0, 0], [f / L, 1], [1 - f / L, 1], [1, 0]]}[kind];
      return rel.map(([t, v]) => ({t: t * L, v}));
    }
    function envText() { return env.map(n => cdpText(n.t) + ' ' + cdpText(n.v)).join('\n') + '\n'; }
    // Same rules as handle_the_special_data() in rotor.c.
    function parseEnvText(text) {
      const nums = [];
      for (const raw of text.split(/\r?\n/)) { const s = raw.trim(); if (!s || s[0] === ';') continue; for (const m of s.match(/[-+]?(\d+\.?\d*|\.\d+)/g) || []) nums.push(Number(m)); }
      if (!nums.length) throw Error('No numbers found in the envelope file.');
      if (nums.length % 2) throw Error('Envelope values are not in time–level pairs.');
      if (nums.length < 4) throw Error('The envelope needs at least two time–level pairs.');
      const pts = []; for (let i = 0; i < nums.length; i += 2) pts.push({t: nums[i], v: nums[i + 1]});
      if (pts[0].t !== 0) throw Error('The first envelope time must be 0.');
      for (let i = 1; i < pts.length; i++) if (!(pts[i].t > pts[i - 1].t)) throw Error('Envelope times must rise: ' + pts[i - 1].t + ' then ' + pts[i].t + '.');
      if (pts.some(n => n.v < 0 || n.v > 1)) throw Error('Envelope levels must be between 0 and 1.');
      if (pts[pts.length - 1].t < .001 || pts[pts.length - 1].t > 60) throw Error('The last envelope time (event length) must be between 0.001 and 60 s in this editor.');
      return pts;
    }

    // Prediction. rotor.c reads the curves once per note set.
    function laneArgument(id, tables) {
      const arg = TL().argument(id, tables);
      if (!arg.startsWith('/')) return Number(arg);
      return {rows: tables[arg].trim().split('\n').map(r => r.split(' ').map(Number))};
    }
    // Recomputes the predicted events when a parameter has changed.
    function refreshModel() {
      if (!TL()) { model = null; return; }
      let P;
      try {
        const t = {};
        P = {mode: ctx.mode, cnt: state.cnt, pmin: laneArgument('pmin', t), pmax: laneArgument('pmax', t), step: laneArgument('step', t), pcyc: laneArgument('prot', t), tcyc: laneArgument('trot', t),
          phas: state.phas, dur: TL().duration, gstp: ctx.mode === 1 ? laneArgument('gstp', t) : 0, stereo: state.stereo, phaseBug: true, maxEvents: 400000};
      } catch (e) { model = {error: e.message}; return; }
      if (!Number.isInteger(P.cnt) || P.cnt < 3 || P.cnt > 127) { model = null; return; }
      const rate = source()?.rate || 48000, k = JSON.stringify([P, rate, envLength()]);
      if (k === modelKey) return; modelKey = k;
      const m = rotorSchedule(P);
      const es = Math.round(envLength() * rate);
      m.envSamples = es; m.rate = rate;
      if (m.events.length) {
        const last = m.events[m.events.length - 1]; m.end = (Math.round(last.t * rate) + es) / rate;
        m.cut = 0; m.silent = 0; for (const e of m.events) { const s = Math.round(e.t * rate); if (s >= m.end * rate) m.silent++; else if (s + es > m.end * rate + 1e-9) m.cut++; }
        let lo = Infinity, hi = -Infinity; for (const e of m.events) { lo = Math.min(lo, e.pitch); hi = Math.max(hi, e.pitch); } m.lo = lo; m.hi = hi;
      }
      model = m;
    }
    const scoreRange = () => { let lo = Math.floor(model.lo) - 2, hi = Math.ceil(model.hi) + 2; if (hi - lo < 12) { const c = (hi + lo) / 2; lo = c - 6; hi = c + 6; } return [lo, hi]; };
    // Score view: the predicted events by time and pitch, with their pan when the output is stereo.
    function drawScore() {
      const box = surface('score'), pan = $('panstrip'); pan.hidden = !state.stereo;
      if (!box) return; const {ctx: c, w, h} = box;
      c.fillStyle = '#e9ece2'; c.fillRect(0, 0, w, h);
      if (!model?.events?.length) { $('scoreend').textContent = ''; return; }
      const dur = TL().duration, span = Math.max(model.end, dur), L = envLength();
      const [lo, hi] = scoreRange();
      const X = t => t / span * w, Y = p => h - 8 - (p - lo) / (hi - lo) * (h - 16);
      c.font = '10px ui-monospace,monospace'; c.fillStyle = '#50605c';
      c.textAlign = 'right'; for (let n = Math.ceil(lo); n <= hi; n++) { if (n % 12 === 0) { line(c, 0, Y(n), w, Y(n), '#c5cdc0'); c.fillText('MIDI ' + n, w - 3, Y(n) - 2); } } c.textAlign = 'left';
      const xd = X(dur); c.setLineDash([4, 3]); line(c, xd, 0, xd, h, '#7a5b16'); c.setLineDash([]);
      line(c, X(model.end), 0, X(model.end), h, '#a34728', 1.5);
      c.fillText('dur', xd + 3, 10); if (X(model.end) - xd > 40 || xd - X(model.end) > 40) c.fillText('end', X(model.end) + 3, 22);
      const many = model.events.length > 30000, colors = ['#315e91', '#ad502a'];
      c.globalAlpha = many ? .5 : .85;
      for (const e of model.events) {
        const x = X(e.t), x2 = Math.min(X(e.t + L), X(model.end)), y = Y(e.pitch);
        c.fillStyle = e.t >= model.end ? '#9aa59a' : colors[e.set % 2];
        c.fillRect(x, y - 1.5, Math.max(1.5, (e.t >= model.end ? X(e.t + L) - x : x2 - x)), 3);
      }
      c.globalAlpha = 1;
      $('scoreend').textContent = seconds(span);
      if (state.stereo) {
        const b = surface('panstrip'); if (b) { const g = b.ctx; g.fillStyle = '#e9ece2'; g.fillRect(0, 0, b.w, b.h); line(g, 0, b.h / 2, b.w, b.h / 2, '#cfd5c8');
          g.fillStyle = '#50605c'; g.font = '10px ui-monospace,monospace'; g.fillText('L', 3, 10); g.fillText('R', 3, b.h - 3);
          for (const e of model.events) { g.fillStyle = colors[e.set % 2]; g.fillRect(X(e.t) - 1, b.h / 2 + e.pan[2] * (b.h / 2 - 4) - 1, 2.5, 2.5); } }
      }
    }
    // Text about the prediction, including the file size.
    function readoutLines() {
      const lines = [];
      if (!model?.events?.length) return lines;
      if (model.capped) lines.push('Prediction stops at 400 000 events (' + model.sets.length + ' sets, up to ' + seconds(model.sets[model.sets.length - 1].t) + '). Output length not predicted.');
      else lines.push('Predicted: ' + model.sets.length + ' sets, ' + model.events.length + ' events. Output ' + seconds(model.end) + ' for dur ' + seconds(TL().duration) + '.');
      const bytes = Math.max(model.capped ? TL().duration : model.end, TL().duration) * (source()?.rate || 48000) * (state.stereo ? 2 : 1) * 4;
      if (bytes > 1e9) lines.push('The output will be about ' + fmt(bytes / 1e9, 1) + ' GB of float audio. The browser engine may run out of memory.');
      if (!model.capped && (model.cut || model.silent)) lines.push('The output ends with the last event written. ' + (model.silent ? model.silent + ' earlier events start after that and are not heard. ' : '') + (model.cut ? model.cut + ' are cut short.' : ''));
      const pmin = TL().lane('pmin'), pmax = TL().lane('pmax');
      if (!(pmin.curve && pmin.points.length) && !(pmax.curve && pmax.points.length) && pmin.value > pmax.value) lines.push('minp is above maxp: CDP prints a warning and reverses the pitch order in each set.');
      if (state.phas > 0) lines.push('phas has no effect in this build.');
      return lines;
    }

    function mountSource(holder) {
      $('file').closest('label').before(
        el('label', {html: 'Built-in cycle <select id="genShape" aria-label="Built-in cycle shape"><option value="sine">Sine</option><option value="triangle">Triangle</option><option value="saw">Sawtooth</option><option value="square">Square</option><option value="pulse">Pulse 1:4</option></select>'}),
        el('button', {id: 'genUse', text: 'Use built-in cycle'}));
      holder.append(el('div', {html:
        '<div class="controls" id="regionControls"><label><input type="checkbox" id="useRegion"> Use a region as the table (editor)</label><label>Start frame <input id="regionStart" type="number" min="0" step="1" value="0" size="8"></label><label>Length (frames) <input id="regionLength" type="number" min="2" step="1" value="1024" size="8"></label><label><input type="checkbox" id="regionSnap" checked> Snap to rising zero crossings</label></div>' +
        '<canvas id="table" class="canvas paper-plot" aria-label="Wave table as CDP reads it"></canvas><div class="subtle mono" id="tableread"></div>'}));
      $('source').setAttribute('aria-label', 'Source waveform. Drag to select a table region');
      $('genUse').onclick = () => { const shape = $('genShape').value; try { region.use = false; ctx.setSource(builtIn(shape), 'Built-in ' + $('genShape').selectedOptions[0].textContent.toLowerCase() + ' cycle (2048 frames)'); } catch (err) { $('filemsg').textContent = err.message; } };
      $('useRegion').onchange = () => { region.use = $('useRegion').checked; if (region.use && source()) { region.length = Math.min(region.length, source().samples.length - region.start); snapRegion(); } regionChanged(); };
      $('regionStart').onchange = () => { const v = $('regionStart').valueAsNumber; if (Number.isFinite(v)) region.start = Math.round(v); snapRegion(); regionChanged(); };
      $('regionLength').onchange = () => { const v = $('regionLength').valueAsNumber; if (Number.isFinite(v)) region.length = Math.round(v); snapRegion(); regionChanged(); };
      $('regionSnap').onchange = () => { region.snap = $('regionSnap').checked; snapRegion(); regionChanged(); };
      new ResizeObserver(drawTable).observe($('table'));
    }
    function mount(holder) {
      const envSection = el('section', {class: 'section', id: 'envSection', html:
        '<div class="head"><h2>Event envelope (env)</h2><label>Shape <select id="envShape"><option value="">Choose…</option><option value="pluck">Pluck</option><option value="bell">Bell</option><option value="swell">Swell</option><option value="even">Even with short fades</option></select></label><button id="envSave">Save env text</button><label class="button">Load env text<input type="file" id="envLoad" accept=".txt,.brk,text/plain" aria-label="Load envelope text file"></label></div>' +
        '<p class="subtle">Time–level pairs applied to every event. Level 0–1. The first time is 0; the last time sets the length of every event.</p>' +
        '<div class="controls"><label>Event length (last env time, s) <input id="envDur" type="number" min="0.001" max="60" step="any" value="0.3"></label><label>Point time (s) <input id="envT" type="number" step="any" disabled></label><label>Level (0–1) <input id="envV" type="number" min="0" max="1" step="any" disabled></label><button id="envDel" disabled>Delete point</button></div>' +
        '<canvas id="env" class="canvas paper-plot" aria-label="Event envelope. Click to add a point, drag to move it"></canvas><div class="msg" id="envmsg" role="status"></div>'});
      holder.closest('section').after(envSection);
      const lanes = $('mainlanes').closest('section');
      lanes.id = 'curveSection';
      lanes.append(el('p', {class: 'subtle', text: 'CDP reads these values once per note set. Ticks mark set starts. Dots on the pitch lanes are predicted events.'}));
      lanes.after(el('section', {class: 'section', html:
        '<div class="head"><h2>Predicted events</h2><output id="scoreread"></output></div><canvas id="score" class="canvas paper-plot" aria-label="Predicted events: time against MIDI pitch"></canvas><canvas id="panstrip" class="canvas paper-plot" aria-label="Predicted stereo positions" hidden></canvas><div class="axis"><span>0 s</span><span id="scoreend"></span></div><div class="subtle" id="rotorRead"></div>'}));
      // Pointer on the envelope: selects a point or adds one.
      $('env').onpointerdown = e => {
        if (e.button !== 0) return; $('env').setPointerCapture(e.pointerId);
        const p = envPointer(e);
        const hit = env.find(n => { const [x, y] = envXY(n, p.w, p.h); return Math.hypot(x - p.px, y - p.py) < 9; });
        if (hit) envSel = hit;
        else {
          if (p.t <= 1e-5 || p.t >= envLength() - 1e-5) return;
          const n = {t: p.t, v: p.v}; env.push(n); env.sort((a, b) => a.t - b.t); envSel = n;
        }
        envDragging = e.pointerId; envChanged();
      };
      $('env').onpointermove = e => { if (envDragging !== e.pointerId || !envSel) return; const p = envPointer(e); moveEnvPoint(envSel, p.t, p.v); envChanged(); };
      $('env').onlostpointercapture = () => { envDragging = null; };
      $('envT').onchange = () => { const v = $('envT').valueAsNumber; if (envSel && Number.isFinite(v)) moveEnvPoint(envSel, v, envSel.v); envChanged(); };
      $('envV').onchange = () => { const v = $('envV').valueAsNumber; if (envSel && Number.isFinite(v)) moveEnvPoint(envSel, envSel.t, clamp(v, 0, 1)); envChanged(); };
      $('envDel').onclick = () => { const i = env.indexOf(envSel); if (i > 0 && i < env.length - 1) env.splice(i, 1); envSel = null; envChanged(); };
      // Changes the event length and scales the envelope with it.
      $('envDur').onchange = () => {
        const L = $('envDur').valueAsNumber;
        if (!Number.isFinite(L) || L < .001 || L > 60) { $('envmsg').textContent = 'Event length must be between 0.001 and 60 s.'; syncEnv(); return; }
        $('envmsg').textContent = ''; const r = L / envLength(); for (const n of env) n.t *= r; env[env.length - 1].t = L; envChanged();
      };
      $('envShape').onchange = e => { if (!e.target.value) return; env = envShape(e.target.value, envLength()); env[env.length - 1].t = envLength(); e.target.value = ''; envSel = null; envChanged(); };
      $('envSave').onclick = () => download(($('presetName').value.trim() || 'ROTOR') + '-env.txt', envText(), 'text/plain');
      $('envLoad').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return;
        try { env = parseEnvText(await f.text()); envSel = null; $('envmsg').textContent = 'Loaded ' + f.name + '.'; envChanged(); } catch (err) { $('envmsg').textContent = err.message; } };
      // Hover on the score describes the nearest event.
      $('score').onpointermove = e => {
        if (!model?.events?.length) return;
        const b = $('score').getBoundingClientRect(), w = b.width, h = b.height, span = Math.max(model.end, TL().duration);
        const [lo, hi] = scoreRange();
        const px = e.clientX - b.left, py = e.clientY - b.top; let best = null, bd = 144;
        for (const ev of model.events) { const dx = ev.t / span * w - px; if (dx > 12 || dx < -12) continue; const dy = h - 8 - (ev.pitch - lo) / (hi - lo) * (h - 16) - py, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = ev; } }
        if (!best) { $('scoreread').textContent = ''; return; }
        let text = 'Set ' + (best.set + 1) + ' · event ' + (best.idx + 1) + ' · ' + seconds(best.t) + ' · MIDI ' + fmt(best.pitch, 2) + ' (' + fmt(mtoh(best.pitch), 2) + ' Hz)';
        if (best.pan) text += ' · pan ' + fmt(best.pan[2], 2);
        if (best.t >= model.end) text += ' · after the output end, not heard';
        $('scoreread').textContent = text;
      };
      $('score').onpointerleave = () => { $('scoreread').textContent = ''; };
      new ResizeObserver(() => { drawEnv(); drawScore(); }).observe($('score'));
      syncEnv();
    }
    function update() {
      if (source() !== lastSource) {   // a new source keeps the region only if it still fits
        lastSource = source(); modelKey = '';
        if (source() && region.start + region.length > source().samples.length) { region.start = 0; region.length = Math.min(region.length, source().samples.length); }
      }
      syncRegion(); refreshModel();
      $('rotorRead').replaceChildren(...readoutLines().map(t => el('div', {text: t})));
      drawScore(); if (source()) drawTable();
    }
    function problem() {
      const n = tableSamples().length, dc = Math.round(state.dove * .001 * source().rate);
      if (dc > 0 && dc * 2 >= n) return 'The dovetails (2 × ' + dc + ' frames) do not fit in the ' + n + '-frame table. Shorten -d to below ' + fmt((Math.ceil(n / 2) - .5) / source().rate * 1000 - .0005, 3) + ' ms.';
      const issue = TL().problem(); if (issue) return issue;
      const pmin = TL().lane('pmin'), pmax = TL().lane('pmax'), fixed = p => !(p.curve && p.points.length);
      if (fixed(pmin) && fixed(pmax) && Math.abs(pmin.value - pmax.value) < 1e-9) return 'minp and maxp are equal. CDP rejects a zero pitch range when both are fixed.';
      if (Math.max(...TL().rows('step').map(n => n.v)) <= 0) return 'step is 0 throughout. CDP never finishes in this case.';
      if (Math.round(envLength() * source().rate) < 1) return 'The event envelope is shorter than one sample.';
      if (model?.error) return model.error;
      if (model?.hang) return 'In mode ' + ctx.mode + ', a set starts at ' + seconds(model.hangAt) + ' where step is 0, so the next set never advances and CDP does not finish. Raise step there.';
      return '';
    }
    // Shades the table region on the source waveform.
    function drawSource(box) {
      if (region.use) {
        const {ctx: c, w, h} = box, n = source().samples.length, x = region.start / n * w, x2 = (region.start + region.length) / n * w;
        c.fillStyle = 'rgba(255,220,112,.22)'; c.fillRect(x, 0, Math.max(1, x2 - x), h);
        line(c, x, 0, x, h, '#ffdc70', 1.5); line(c, x2, 0, x2, h, '#ffdc70', 1.5);
      }
      drawTable();
    }
    // Drag on the source to select a table region.
    function pointerDown(e) { if (e.button !== 0 || !source()) return false; $('source').setPointerCapture(e.pointerId); regionDrag = {id: e.pointerId, from: sourceFrame(e)}; return true; }
    // Dragging on the source selects the table region.
    function pointerMove(e) {
      if (!regionDrag || e.pointerId !== regionDrag.id) return false;
      const f = sourceFrame(e), a = Math.min(f, regionDrag.from), b = Math.max(f, regionDrag.from);
      if (b - a < 2) return true; region.use = true; region.start = a; region.length = b - a; syncRegion(); ctx.redrawSource(); return true;
    }
    function pointerLost() { if (regionDrag && region.use) { snapRegion(); regionChanged(); } regionDrag = null; return true; }
    // Status text: rendered length compared with the predicted length.
    function rendered(data) {
      const out = CDP.util.parseWave(data.out, true), predicted = model?.end && !model.capped ? ' · predicted ' + seconds(model.end) : '';
      return 'Rendered · ' + seconds(out.d) + predicted + ' · ' + out.channels + ' ch · ' + out.rate + ' Hz';
    }
    function restore(p) {
      const r = p?.table, okRegion = r && typeof r.use === 'boolean' && typeof r.snap === 'boolean' && Number.isInteger(r.start) && r.start >= 0 && Number.isInteger(r.length) && r.length >= 2;
      let pts; try { pts = parseEnvText((p?.envelope || []).map(a => Array.isArray(a) ? a.join(' ') : 'x').join('\n')); } catch { pts = null; }
      if (!okRegion || !pts || p.automation.duration < 1) throw Error('Incompatible or incomplete ROTOR preset.');
      Object.assign(region, {use: r.use, start: r.start, length: r.length, snap: r.snap}); env = pts; envSel = null; modelKey = ''; syncEnv();
    }
    return {mount, mountSource, update, drawSource, pointerDown, pointerMove, pointerLost, problem, rendered, restore,
      earlyProblem: regionProblem,
      laneOverlay: (c, w, h, id, lane) => {   // predicted events on the pitch lanes, set starts on every lane
        if (!model?.sets) return;
        const dur = lane.duration; c.save();
        if (id === 'pmin' || id === 'pmax') {
          c.fillStyle = 'rgba(23,45,49,.55)'; let drawn = 0;
          for (const e of model.events) { if (e.t > dur) continue; if (++drawn > 20000) break; c.fillRect(e.t / dur * w - 1, lane.y(e.pitch) - 1, 2.5, 2.5); }
        }
        c.globalAlpha = .7; let drawn = 0;
        for (const s of model.sets) { if (s.t > dur || ++drawn > 4000) break; const x = s.t / dur * w; line(c, x, h - 8, x, h, '#7a5b16', 1); }
        c.restore();
      },
      inputFiles: () => ({'/in.wav': tableBytes()}),
      argument: tables => { tables['/env.txt'] = envText(); return '/env.txt'; },
      save: () => ({envelope: env.map(n => [n.t, n.v]), table: {...region}})};
  };
  // Presets from the single-file editor: no source reference, and the curve snapshot keeps roll and pitch snap per pitch lane.
  window.ROTOR_IMPORT = function (p, ctx) {
    if (!p || typeof p !== 'object' || !p.automation || typeof p.automation !== 'object') return p;
    const q = {...p, automation: {...p.automation}};
    if (!q.reference) q.reference = {seconds: ctx.d, rate: ctx.rate};
    const a = q.automation;
    if (a.roll && typeof a.roll === 'object') { a.pitchRoll = a.roll.pmin === true; a.rolls = {pmax: a.roll.pmax === true}; delete a.roll; }
    if (a.pitchSnap && typeof a.pitchSnap === 'object') { const s = a.pitchSnap; a.pitchSnap = s.pmin ?? true; a.pitchSnaps = {pmax: s.pmax ?? true}; }
    return q;
  };
})();
CDP.process({
  key: 'rotor', program: 'rotor', argv0: 'rotor', title: 'ROTOR', processId: 'cdp.rotor.rotor',
  paths: {cdp: 'Time domain › EXTEND › ROTOR', command: 'rotor rotor'},
  manual: 'rotor', engine: ['rotor'], output: '-f', mono: true,
  intro: 'Play a wave table as sets of enveloped events. Two rotating lines set each event’s pitch and onset: one widens and narrows the pitch spread of a set, the other the spacing.',
  modes: [{label: 'Sets start every gstp seconds'}, {label: 'Next set follows the last event'}, {label: 'Next set starts on the last event'}],
  sourceCheck: (s, ctx) => ctx.source.samples.length < 2 ? 'The source needs at least two frames.' : '',
  timeline: {native: 'dur', desc: 'Output duration', unit: 's', range: [1, 32767], init: 20},
  rollStyle: 'frame-step',   // the single-file ROTOR writes each roll change as a two-point step inside one sample frame
  params: [
    {id: 'cnt', native: 'cnt', desc: 'Events per set', type: 'integer', range: [3, 127], init: 7},
    {id: 'pmin', native: 'minp', desc: 'Lowest pitch', type: 'curve', unit: 'MIDI', range: [0, 127], init: 48, pitch: 'midi', view: [24, 96]},
    {id: 'pmax', native: 'maxp', desc: 'Highest pitch', type: 'curve', unit: 'MIDI', range: [0, 127], init: 72, pitch: 'midi', view: [24, 96]},
    {id: 'step', native: 'step', desc: 'Largest onset step', type: 'curve', unit: 's', range: [0, 4], init: .1, view: [0, 1]},
    {id: 'prot', native: 'prot', desc: 'Sets per pitch turn', type: 'curve', unit: 'sets', range: [4, 256], rangeText: '4–256', note: 'rounded', init: 16, integer: true, view: [4, 64]},
    {id: 'trot', native: 'trot', desc: 'Sets per time turn', type: 'curve', unit: 'sets', range: [4, 256], rangeText: '4–256', note: 'rounded', init: 16, integer: true, view: [4, 64]},
    {id: 'phas', native: 'phas', desc: 'Initial phase', type: 'number', range: [0, 1], note: 'ignored by this build', init: 0, value: s => ROTOR_TEXT(s.phas)},
    {id: 'gstp', native: 'gstp', desc: 'Set start step', type: 'curve', unit: 's', range: [.1, 60], rangeText: 'mode 1, 0.1–60 s', init: 4, modes: [1], view: [.1, 10]},
    {id: 'dove', native: 'dove', flag: '-d', desc: 'Table dovetails', type: 'number', unit: 'ms', range: [0, 5], init: 0, omitWhen: s => !(s.dove > 0), value: s => ROTOR_TEXT(s.dove)},
    {id: 'stereo', flag: '-s', desc: 'Stereo width', type: 'switch', label: 'Stereo width (-s)'}
  ],
  groups: {groups: {'Pitch range': ['pmin', 'pmax'], 'Timing': ['step', 'gstp'], 'Rotation': ['prot', 'trot']}},
  groupLabels: {groups: 'Groups'},
  modules: [{use: 'rotorTable'}],
  // rotor.c accepts -d before -s only.
  argv: m => ['@module:rotorTable', 'cnt', 'pmin', 'pmax', 'step', 'prot', 'trot', 'phas', '@duration', ...(m === 1 ? ['gstp'] : []), 'dove', 'stereo'],
  importPreset: (p, ctx) => ROTOR_IMPORT(p, ctx),
  notesHTML: '<summary>Engine notes · rotor.c behaviour not in the manual</summary><ul>' +
    '<li>The whole input file is one cycle of a wave table. At MIDI pitch p the file is read 8.18 × 2<sup>p/12</sup> times per second. A long sound is therefore sped up hundreds of times, which is why the CDP manual describes the output as noise. Use a single cycle, or a short region of a sound.</li>' +
    '<li>Within a set, event n of cnt sits at fraction n ÷ (cnt − 1) along a line between minp and maxp. The pitch line turns by 1 ÷ prot of a circle per set, so the spread follows a sine: the first set is a single repeated pitch at the centre. The time line turns by 1 ÷ trot per set and the spacing is |step × cos(angle)|.</li>' +
    '<li>phas is ignored: rotor.c reads it as an integer, so every value from 0 to 1 starts the pitch line at 0.</li>' +
    '<li>Curves are read at the end of each set, at that set’s start time, and apply from the next set. The first set uses the values at 0 s. prot and trot are rounded to whole numbers; prot is re-read only when the pitch line completes a turn.</li>' +
    '<li>Output ends where the last event written ends. If an earlier set lasts longer, its later events are cut off or never sound.</li>' +
    '<li>step 0 never finishes: in every mode when the whole step lane is 0, and in modes 2–3 whenever a set starts where step is 0. The editor blocks these cases.</li>' +
    '<li>With -s, each event is panned by its position in the set, scaled by the cosine of the time-line angle.</li>' +
    '<li>The table’s last sample is followed by 0, not by its first sample. Tables that do not end near 0 click once per cycle; use -d or a region that starts and ends at a zero crossing.</li>' +
    '<li>Options are accepted only in the order -d, -s. Output louder than 0.95 is normalised to 0.95; quieter output is left as it is.</li></ul>',
  css: '.help pre{white-space:pre-wrap;background:var(--soft);padding:6px}#rotorRead div{margin:2px 0}#curveSection>.subtle,#envSection>.subtle{margin:2px 0 4px;font-size:12px}#env{height:170px;cursor:crosshair}#table{height:90px}#score{height:240px}#panstrip{height:46px;margin-top:4px}#tableread{min-height:1.4em;margin:2px 0}#scoreread{font:12px ui-monospace,monospace}'
});
