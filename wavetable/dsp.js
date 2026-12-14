// Wavetable cycle extractor: signal processing (own DSP, not a CDP process).
// Pure functions, no DOM. Loaded by wavetable/index.html as window.WT and by wavetable/tests/dsp-test.js in Node.
//
// Contents
//   fft(re, im, inverse)           in-place radix-2 FFT
//   trackPitch(x, sr, opt, onProgress)   YIN difference function per frame + candidate dips + Viterbi path (pYIN-like)
//   f0At(track, t)                 pitch (Hz) at time t from the track, 0 when unvoiced
//   trackPartial / trackManual      lowest strong spectral partial; fixed manual pitch (for inharmonic sounds)
//   zeroCrossing(x, pos, dir)      previous or next rising zero crossing
//   spectralSnapshot(x, sr, t, f0, opt)  partials moved to the nearest harmonic, table built additively
//   refinePeriod(x, sr, centre, P) local YIN search around an approximate period, fractional result
//   extractCycle(x, sr, t, f0, opt)   one period resampled to N points, start chosen by the anchor rule
//   encodeWav(data, sr, bits, clm) mono WAV (16/24-bit PCM or 32-bit float), optional Serum-style 'clm ' frame marker
//   zipStore(files)                ZIP archive without compression
(function (root) {
'use strict';

function nextPow2(n) { let p = 1; while (p < n) p <<= 1; return p; }

function fft(re, im, inverse) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (inverse ? 2 : -2) * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang), half = len >> 1;
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < half; k++) {
        const a = i + k, b = a + half;
        const tr = re[b] * cr - im[b] * ci, ti = re[b] * ci + im[b] * cr;
        re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
        const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr;
      }
    }
  }
  if (inverse) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
}

// Cumulative mean normalised difference (YIN steps 2-3) of the frame that starts at sample `start`.
// W = integration window, maxLag = largest lag. Uses FFT correlation. Returns Float64Array d' (length maxLag+1).
function makeYin(W, maxLag) {
  const L = W + maxLag, n = nextPow2(L);
  const ar = new Float64Array(n), ai = new Float64Array(n), br = new Float64Array(n), bi = new Float64Array(n);
  const sq = new Float64Array(L + 1), d = new Float64Array(maxLag + 1);
  return function (x, start) {
    ar.fill(0); ai.fill(0); br.fill(0); bi.fill(0);
    sq[0] = 0;
    for (let j = 0; j < L; j++) {
      const i = start + j, v = i >= 0 && i < x.length ? x[i] : 0;
      ar[j] = v; if (j < W) br[j] = v;
      sq[j + 1] = sq[j] + v * v;
    }
    fft(ar, ai, false); fft(br, bi, false);
    for (let k = 0; k < n; k++) { // conj(B) * A
      const r = br[k] * ar[k] + bi[k] * ai[k], im = br[k] * ai[k] - bi[k] * ar[k];
      ar[k] = r; ai[k] = im;
    }
    fft(ar, ai, true);
    const e1 = sq[W];
    d[0] = 1;
    let sum = 0;
    for (let tau = 1; tau <= maxLag; tau++) {
      const v = Math.max(0, e1 + (sq[tau + W] - sq[tau]) - 2 * ar[tau]);
      sum += v;
      d[tau] = sum > 0 ? v * tau / sum : 1;
    }
    return {d, energy: e1 / W};
  };
}

// Local minima of d' between minLag and maxLag-1, parabolic refinement, the `k` lowest.
function dips(d, minLag, maxLag, k) {
  const out = [];
  for (let t = Math.max(2, minLag); t < maxLag; t++) {
    if (d[t] < d[t - 1] && d[t] <= d[t + 1]) {
      const a = d[t - 1], b = d[t], c = d[t + 1], den = a - 2 * b + c;
      const off = den > 0 ? Math.max(-0.5, Math.min(0.5, 0.5 * (a - c) / den)) : 0;
      out.push({lag: t + off, v: Math.max(0, b - 0.25 * (a - c) * off)});
    }
  }
  out.sort((p, q) => p.v - q.v);
  return out.slice(0, k);
}

// Pitch track. opt: fmin, fmax (Hz), hop (s), voicing (largest d' still counted as pitched, 0..1),
// gate (dB below the loudest frame treated as silence), jump (cost per octave of change between frames).
// Async: yields to the browser every few hundred frames; onProgress(fraction).
async function trackPitch(x, sr, opt = {}, onProgress) {
  const fmin = opt.fmin || 50, fmax = opt.fmax || 1200, hopS = opt.hop || 0.005;
  const voicing = opt.voicing ?? 0.3, gate = opt.gate ?? 50, jump = opt.jump ?? 2.5;
  const maxLag = Math.ceil(sr / fmin) + 1, minLag = Math.max(2, Math.floor(sr / fmax));
  const W = maxLag, hop = Math.max(1, Math.round(hopS * sr));
  const yin = makeYin(W, maxLag);
  const count = Math.max(1, Math.floor(x.length / hop) + 1);
  const frames = new Array(count);
  let loud = 0;
  for (let f = 0; f < count; f++) {
    const centre = f * hop, start = centre - Math.floor((W + maxLag) / 2);
    const {d, energy} = yin(x, start);
    frames[f] = {cands: dips(d, minLag, maxLag, 6), energy};
    if (energy > loud) loud = energy;
    if (f % 300 === 299) { if (onProgress) onProgress(f / count); await new Promise(r => setTimeout(r, 0)); }
  }
  // Viterbi over the candidate dips plus one unpitched state per frame.
  const floor = loud * Math.pow(10, -gate / 10), UV = voicing, SWITCH = 0.25;
  let prev = null;
  const back = new Array(count);
  for (let f = 0; f < count; f++) {
    const fr = frames[f], silent = fr.energy <= floor;
    const lag0 = fr.cands.reduce((m, c) => Math.min(m, c.v < voicing ? c.lag : Infinity), Infinity);
    const states = fr.cands.map(c => ({lag: c.lag, v: c.v,
      e: c.v + (silent ? 2 : 0) + (isFinite(lag0) ? 0.08 * Math.max(0, Math.log2(c.lag / lag0)) : 0)}));
    states.push({lag: 0, v: 1, e: silent ? 0 : UV});
    const cost = new Float64Array(states.length), from = new Int32Array(states.length);
    for (let s = 0; s < states.length; s++) {
      if (!prev) { cost[s] = states[s].e; from[s] = -1; continue; }
      let best = Infinity, arg = 0;
      for (let p = 0; p < prev.states.length; p++) {
        const a = prev.states[p].lag, b = states[s].lag;
        const tr = a && b ? jump * Math.abs(Math.log2(a / b)) : (a || b ? SWITCH : 0);
        const c = prev.cost[p] + tr;
        if (c < best) { best = c; arg = p; }
      }
      cost[s] = best + states[s].e; from[s] = arg;
    }
    back[f] = {states, from};
    prev = {states, cost};
  }
  const f0 = new Float32Array(count), conf = new Float32Array(count);
  let s = 0;
  for (let i = 1; i < prev.cost.length; i++) if (prev.cost[i] < prev.cost[s]) s = i;
  for (let f = count - 1; f >= 0; f--) {
    const st = back[f].states[s];
    f0[f] = st.lag ? sr / st.lag : 0;
    conf[f] = st.lag ? 1 - st.v : 0;
    s = back[f].from[s];
  }
  if (onProgress) onProgress(1);
  const energy = new Float32Array(count);
  for (let f = 0; f < count; f++) energy[f] = frames[f].energy;
  return {f0, conf, energy, hop: hop / sr, sr, fmin, fmax};
}

function f0At(track, t) {
  const p = t / track.hop, i = Math.floor(p), fr = p - i, n = track.f0.length;
  if (i < 0 || i >= n) return 0;
  const a = track.f0[i], b = i + 1 < n ? track.f0[i + 1] : 0;
  if (a && b) return Math.exp(Math.log(a) * (1 - fr) + Math.log(b) * fr);
  return fr < 0.5 ? a : b;
}

// Local YIN search for the period near `centre` (samples), within ±12 % of P. Returns a fractional period or P.
function refinePeriod(x, sr, centre, P) {
  const maxLag = Math.ceil(P * 1.12) + 2, minLag = Math.max(2, Math.floor(P * 0.88));
  const W = Math.max(Math.ceil(2 * P), 64);
  const {d} = makeYin(W, maxLag)(x, Math.round(centre - (W + maxLag) / 2));
  const c = dips(d, minLag, maxLag, 1)[0];
  return c ? c.lag : P;
}

// Bandlimited value of x at fractional position pos. fc = cutoff as a fraction of the source Nyquist.
const TAPS = 16;
function interp(x, pos, fc) {
  const i0 = Math.floor(pos), n = x.length;
  let sum = 0, wsum = 0;
  for (let k = i0 - TAPS + 1; k <= i0 + TAPS; k++) {
    const u = pos - k, z = Math.PI * u * fc;
    const sinc = u === 0 ? 1 : Math.sin(z) / z;
    const w = 0.42 + 0.5 * Math.cos(Math.PI * u / TAPS) + 0.08 * Math.cos(2 * Math.PI * u / TAPS);
    const v = k >= 0 && k < n ? x[k] : 0;
    sum += v * sinc * w; wsum += sinc * w;
  }
  return wsum ? sum / wsum * 1 : 0;
}

// Phase of the fundamental (frequency sr/P) around `centre`, Hann window over two periods.
function fundamentalPhase(x, centre, P) {
  const w = 2 * P, a = Math.ceil(centre - P), b = Math.floor(centre + P);
  let re = 0, im = 0;
  for (let j = a; j <= b; j++) {
    if (j < 0 || j >= x.length) continue;
    const u = j - centre, win = 0.5 + 0.5 * Math.cos(2 * Math.PI * u / w), ph = 2 * Math.PI * u / P;
    re += x[j] * win * Math.cos(ph); im -= x[j] * win * Math.sin(ph);
  }
  return {phase: Math.atan2(im, re), amp: Math.hypot(re, im)};
}

// One cycle at time t (s). opt: N (points), anchor ('phase' | 'zero'), average (cycles), seam, dc, normalise.
// Returns {data: Float32Array(N), start (samples), period (samples), f0, t, peak}.
function extractCycle(x, sr, t, f0, opt = {}) {
  const N = opt.N || 2048, avg = Math.max(1, opt.average || 1);
  const centre = t * sr;
  if (opt.region) return finishCycle(x, sr, t, opt.region.start, opt.region.end - opt.region.start, N, 1, opt);
  const P = opt.refine === false ? sr / f0 : refinePeriod(x, sr, centre, sr / f0);
  // Start where the fundamental is a rising sine (phase -pi/2), the nearest such point to centre - P/2.
  const {phase} = fundamentalPhase(x, centre, P);
  let start = centre - (phase + Math.PI / 2) / (2 * Math.PI) * P;
  start += Math.round((centre - P / 2 - start) / P) * P;
  if (opt.anchor === 'zero') {
    let best = null;
    for (let j = Math.floor(start - P / 2); j < start + P / 2; j++) {
      if (j < 0 || j + 1 >= x.length) continue;
      if (x[j] <= 0 && x[j + 1] > 0) {
        const z = j + x[j] / (x[j] - x[j + 1]);
        if (best === null || Math.abs(z - start) < Math.abs(best - start)) best = z;
      }
    }
    if (best !== null) start = best;
  }
  return finishCycle(x, sr, t, start, P, N, avg, opt);
}

// Read `avg` periods of length P from `start` (centred on it), resample each to N points, average, then seam/DC/normalise.
function finishCycle(x, sr, t, start, P, N, avg, opt) {
  const first = start - Math.floor((avg - 1) / 2) * P;
  const fc = Math.min(1, N / P) * 0.97;
  const data = new Float32Array(N);
  let endDiff = 0;
  for (let c = 0; c < avg; c++) {
    const s0 = first + c * P;
    for (let k = 0; k < N; k++) data[k] += interp(x, s0 + k * P / N, fc) / avg;
    endDiff += (interp(x, s0 + P, fc) - interp(x, s0, fc)) / avg;
  }
  if (opt.seam !== false) for (let k = 0; k < N; k++) data[k] -= endDiff * k / N;
  if (opt.dc !== false) { let m = 0; for (const v of data) m += v; m /= N; for (let k = 0; k < N; k++) data[k] -= m; }
  let peak = 0; for (const v of data) peak = Math.max(peak, Math.abs(v));
  if (opt.normalise !== false && peak > 0) for (let k = 0; k < N; k++) data[k] *= 0.99 / peak;
  return {data, start, period: P, f0: sr / P, t, peak, seamJump: endDiff};
}

// ---- Detectors for inharmonic material (added 2026-12-14; YIN above is unchanged) ----

// Lowest strong partial: STFT peak picking. In each frame, the lowest tonal spectral peak between fmin and fmax whose level is
// within `range` dB (default 20) of the frame's strongest peak, then a 5-frame median. Same result shape as trackPitch. opt: fmin, fmax, hop, range, gate.
async function trackPartial(x, sr, opt = {}, onProgress) {
  const fmin = opt.fmin || 50, fmax = opt.fmax || 1200, hopS = opt.hop || 0.005, range = opt.range ?? 20, gate = opt.gate ?? 50;
  const win = Math.min(16384, Math.max(2048, nextPow2(Math.ceil(4 * sr / fmin)))), n = 2 * win;
  const hop = Math.max(1, Math.round(hopS * sr)), count = Math.max(1, Math.floor(x.length / hop) + 1);
  const re = new Float64Array(n), im = new Float64Array(n), mag = new Float64Array(n / 2), hann = new Float64Array(win);
  for (let i = 0; i < win; i++) hann[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / win);
  const f0 = new Float32Array(count), conf = new Float32Array(count), energy = new Float32Array(count);
  const kmin = Math.max(2, Math.floor(fmin * n / sr)), kmax = Math.min(n / 2 - 2, Math.ceil(fmax * n / sr));
  let loud = 0;
  for (let f = 0; f < count; f++) {
    re.fill(0); im.fill(0);
    const start = f * hop - win / 2; let e = 0;
    for (let i = 0; i < win; i++) { const j = start + i, v = j >= 0 && j < x.length ? x[j] : 0; re[i] = v * hann[i]; e += v * v; }
    energy[f] = e / win; if (energy[f] > loud) loud = energy[f];
    fft(re, im, false);
    let top = 0;
    for (let k = 1; k < n / 2; k++) { mag[k] = Math.hypot(re[k], im[k]); if (mag[k] > top) top = mag[k]; }
    const floor = top * Math.pow(10, -range / 20);
    for (let k = kmin; k <= kmax; k++) {
      if (mag[k] > floor && mag[k] > mag[k - 1] && mag[k] >= mag[k + 1] && prominent(mag, k)) {
        const a = Math.log(mag[k - 1] + 1e-30), b = Math.log(mag[k]), c = Math.log(mag[k + 1] + 1e-30), den = a - 2 * b + c;
        const off = den < 0 ? 0.5 * (a - c) / den : 0;
        f0[f] = (k + off) * sr / n; conf[f] = Math.min(1, 20 * Math.log10(mag[k] / floor) / range); break;
      }
    }
    if (f % 100 === 99) { if (onProgress) onProgress(f / count); await new Promise(r => setTimeout(r, 0)); }
  }
  const silent = loud * Math.pow(10, -gate / 10);
  for (let f = 0; f < count; f++) if (energy[f] <= silent) { f0[f] = 0; conf[f] = 0; }
  // 5-frame median: removes single-frame jumps to another peak.
  const med = Float32Array.from(f0);
  for (let f = 2; f < count - 2; f++) { const w = [f0[f - 2], f0[f - 1], f0[f], f0[f + 1], f0[f + 2]].sort((a, b) => a - b); med[f] = w[2]; }
  if (onProgress) onProgress(1);
  return {f0: med, conf, energy, hop: hop / sr, sr, fmin, fmax, kind: 'partial'};
}

// A peak is tonal when it stands at least 10 dB above the mean level of the surrounding quarter octave on each side
// (the peak's own main lobe excluded). Broad noise humps fail this test.
function prominent(mag, k) {
  const lo = Math.max(1, Math.floor(k / 1.19)), hi = Math.min(mag.length - 1, Math.ceil(k * 1.19));
  let sum = 0, m = 0;
  for (let j = lo; j <= hi; j++) if (Math.abs(j - k) > 8) { sum += mag[j]; m++; }
  return !m || mag[k] > 3.16 * sum / m;
}

// Manual base pitch: the same frequency wherever the sound is above the silence gate.
function trackManual(x, sr, hz, opt = {}) {
  const hop = Math.max(1, Math.round((opt.hop || 0.005) * sr)), count = Math.max(1, Math.floor(x.length / hop) + 1), gate = opt.gate ?? 50;
  const energy = new Float32Array(count), f0 = new Float32Array(count), conf = new Float32Array(count);
  let loud = 0;
  for (let f = 0; f < count; f++) { let e = 0, m = 0; for (let j = f * hop - hop; j < f * hop + hop; j++) if (j >= 0 && j < x.length) { e += x[j] * x[j]; m++; } energy[f] = m ? e / m : 0; loud = Math.max(loud, energy[f]); }
  const silent = loud * Math.pow(10, -gate / 10);
  for (let f = 0; f < count; f++) if (energy[f] > silent) { f0[f] = hz; conf[f] = 1; }
  return {f0, conf, energy, hop: hop / sr, sr, fmin: opt.fmin || Math.min(50, hz / 2), fmax: opt.fmax || Math.max(1000, hz * 2), kind: 'manual'};
}

// Rising zero crossing before (dir -1) or after (dir +1) the fractional position pos. Returns a fractional position or null.
function zeroCrossing(x, pos, dir) {
  const lim = Math.round(x.length);
  if (dir > 0) { for (let j = Math.floor(pos); j + 1 < lim; j++) { if (x[j] <= 0 && x[j + 1] > 0) { const z = j + x[j] / (x[j] - x[j + 1]); if (z > pos + 1e-6) return z; } } }
  else { for (let j = Math.ceil(pos) - 1; j >= 0; j--) { if (x[j] <= 0 && x[j + 1] > 0) { const z = j + x[j] / (x[j] - x[j + 1]); if (z < pos - 1e-6) return z; } } }
  return null;
}

// Spectral snapshot: the spectrum around time t, each peak moved to the nearest harmonic of f0, table built additively.
// opt: N, window (periods, default 16; Blackman-Harris), range (dB below the strongest peak still used, default 60), phases ('sine' | 'source').
// Returns the same shape as extractCycle, plus harmonics: [{h, amp, main: Hz of the strongest peak, from: [Hz of all peaks merged into h]}].
function spectralSnapshot(x, sr, t, f0, opt = {}) {
  const N = opt.N || 2048, periods = opt.window || 16, range = opt.range ?? 60;
  const win = Math.max(256, Math.round(periods * sr / f0)), n = nextPow2(win) * 4;
  const re = new Float64Array(n), im = new Float64Array(n), c = Math.round(t * sr);
  for (let i = 0; i < win; i++) { const j = c - (win >> 1) + i, v = j >= 0 && j < x.length ? x[j] : 0; const a = 2 * Math.PI * i / win; re[i] = v * (0.35875 - 0.48829 * Math.cos(a) + 0.14128 * Math.cos(2 * a) - 0.01168 * Math.cos(3 * a)); }
  fft(re, im, false);
  const mag = new Float64Array(n / 2); let top = 0;
  for (let k = 1; k < n / 2; k++) { mag[k] = Math.hypot(re[k], im[k]); top = Math.max(top, mag[k]); }
  const floor = top * Math.pow(10, -range / 20), H = Math.min(N / 2 - 1, Math.floor(sr / 2 / f0));
  const pow = new Float64Array(H + 1), ph = new Float64Array(H + 1), best = new Float64Array(H + 1), main = new Float64Array(H + 1), from = Array.from({length: H + 1}, () => []);
  for (let k = 2; k < n / 2 - 1; k++) {
    if (mag[k] <= floor || mag[k] <= mag[k - 1] || mag[k] < mag[k + 1]) continue;
    const hz = k * sr / n, h = Math.round(hz / f0);
    if (h < 1 || h > H) continue;
    pow[h] += mag[k] * mag[k]; from[h].push(Math.round(hz * 10) / 10);
    if (mag[k] > best[h]) { best[h] = mag[k]; ph[h] = Math.atan2(im[k], re[k]); main[h] = hz; }
  }
  const data = new Float32Array(N), harmonics = [];
  for (let h = 1; h <= H; h++) {
    if (!pow[h]) continue;
    const amp = Math.sqrt(pow[h]) / top, phase = opt.phases === 'source' ? ph[h] + Math.PI / 2 : 0;
    harmonics.push({h, amp, main: main[h], from: from[h]});
    for (let k = 0; k < N; k++) data[k] += amp * Math.sin(2 * Math.PI * h * k / N + phase);
  }
  if (opt.dc !== false) { let m = 0; for (const v of data) m += v; m /= N; for (let k = 0; k < N; k++) data[k] -= m; }
  let peak = 0; for (const v of data) peak = Math.max(peak, Math.abs(v));
  if (opt.normalise !== false && peak > 0) for (let k = 0; k < N; k++) data[k] *= 0.99 / peak;
  return {data, start: c - win / 2, period: sr / f0, f0, t, peak, seamJump: 0, harmonics, window: win};
}

function encodeWav(data, sr, bits = 24, clm = false) {
  const bps = bits / 8, float = bits === 32, dataLen = data.length * bps;
  const clmText = clm ? '<!>' + clm + ' 10000000 wavetable (www.xferrecords.com)' : '';
  const clmLen = clmText.length + (clmText.length & 1);
  const len = 44 + (clm ? 8 + clmLen : 0) + dataLen;
  const buf = new ArrayBuffer(len), v = new DataView(buf);
  let o = 0;
  const str = s => { for (let i = 0; i < s.length; i++) v.setUint8(o++, s.charCodeAt(i)); };
  const u32 = n => { v.setUint32(o, n, true); o += 4; }, u16 = n => { v.setUint16(o, n, true); o += 2; };
  str('RIFF'); u32(len - 8); str('WAVE');
  str('fmt '); u32(16); u16(float ? 3 : 1); u16(1); u32(sr); u32(sr * bps); u16(bps); u16(bits);
  if (clm) { str('clm '); u32(clmText.length); str(clmText); if (clmText.length & 1) v.setUint8(o++, 0); }
  str('data'); u32(dataLen);
  for (let i = 0; i < data.length; i++) {
    const s = Math.max(-1, Math.min(1, data[i]));
    if (float) { v.setFloat32(o, s, true); o += 4; }
    else if (bits === 16) { v.setInt16(o, Math.round(s * 32767), true); o += 2; }
    else { const q = Math.round(s * 8388607); v.setUint8(o, q & 255); v.setUint8(o + 1, (q >> 8) & 255); v.setUint8(o + 2, (q >> 16) & 255); o += 3; }
  }
  return new Uint8Array(buf);
}

const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(b) { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }

// files: [{name, data: Uint8Array}] -> Uint8Array (stored, no compression)
function zipStore(files) {
  const enc = new TextEncoder(), parts = [], central = [];
  let off = 0;
  for (const f of files) {
    const name = enc.encode(f.name), crc = crc32(f.data), h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint32(14, crc, true);
    h.setUint32(18, f.data.length, true); h.setUint32(22, f.data.length, true); h.setUint16(26, name.length, true);
    parts.push(new Uint8Array(h.buffer), name, f.data);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint32(16, crc, true);
    c.setUint32(20, f.data.length, true); c.setUint32(24, f.data.length, true); c.setUint16(28, name.length, true); c.setUint32(42, off, true);
    central.push(new Uint8Array(c.buffer), name);
    off += 30 + name.length + f.data.length;
  }
  const csize = central.reduce((s, p) => s + p.length, 0), e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true);
  e.setUint32(12, csize, true); e.setUint32(16, off, true);
  const all = [...parts, ...central, new Uint8Array(e.buffer)], out = new Uint8Array(all.reduce((s, p) => s + p.length, 0));
  let o = 0; for (const p of all) { out.set(p, o); o += p.length; }
  return out;
}

const WT = {fft, trackPitch, trackPartial, trackManual, zeroCrossing, spectralSnapshot, f0At, refinePeriod, extractCycle, fundamentalPhase, encodeWav, zipStore, crc32};
if (typeof module !== 'undefined' && module.exports) module.exports = WT; else root.WT = WT;
})(typeof self !== 'undefined' ? self : this);
