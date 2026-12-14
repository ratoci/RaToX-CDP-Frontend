// Node test of wavetable/dsp.js: pitch track on synthetic tones, cycle extraction, WAV and ZIP output.
// Run: node wavetable/tests/dsp-test.js
'use strict';
const WT = require('../dsp.js');
const assert = (ok, msg) => { if (!ok) { console.error('FAIL ' + msg); process.exitCode = 1; } else console.log('ok   ' + msg); };

(async () => {
  const sr = 48000, dur = 2, n = sr * dur, x = new Float32Array(n);
  // Glide 110 -> 330 Hz, 12 harmonics with a strong 2nd harmonic (octave-error bait), light noise, 0.2 s silence at the end.
  let ph = 0; const fAt = t => 110 * Math.pow(3, t / 1.8);
  for (let i = 0; i < n; i++) {
    const t = i / sr; if (t > 1.8) break;
    ph += 2 * Math.PI * fAt(t) / sr;
    let v = 0; for (let h = 1; h <= 12; h++) v += (h === 2 ? 1.5 : 1 / h) * Math.sin(h * ph);
    x[i] = 0.3 * v + 0.01 * (Math.random() * 2 - 1);
  }
  const tr = await WT.trackPitch(x, sr, {fmin: 50, fmax: 1000});
  let worst = 0, unv = 0;
  for (let f = 0; f < tr.f0.length; f++) {
    const t = f * tr.hop; if (t < 0.05 || t > 1.75) continue;
    if (!tr.f0[f]) { unv++; continue; }
    worst = Math.max(worst, Math.abs(1200 * Math.log2(tr.f0[f] / fAt(t))));
  }
  assert(unv === 0, 'tone is pitched in every frame (' + unv + ' unpitched)');
  assert(worst < 20, 'pitch error under 20 cents (worst ' + worst.toFixed(1) + ')');
  assert(WT.f0At(tr, 1.9) === 0, 'silence at the end is unpitched');

  // Steady tone with a non-integer period: refined f0, phase alignment between cycles, loop seam.
  const y = new Float32Array(sr), f = 187.3; // non-integer period
  for (let i = 0; i < sr; i++) { const p = 2 * Math.PI * f * i / sr; y[i] = Math.sin(p + 0.7) + 0.5 * Math.sin(2 * p + 0.7 * 2 + 1) + 0.25 * Math.sin(5 * p + 3.5 + 0.2); }
  const ty = await WT.trackPitch(y, sr, {});
  const c = WT.extractCycle(y, sr, 0.5, WT.f0At(ty, 0.5), {N: 2048, normalise: false, seam: false, dc: false});
  assert(Math.abs(c.f0 - f) < 0.05, 'refined f0 ' + c.f0.toFixed(3) + ' Hz (true ' + f + ')');
  // Phase alignment check independent of harmonic phases: two cycles from different times must match.
  const c2 = WT.extractCycle(y, sr, 0.73, WT.f0At(ty, 0.73), {N: 2048, normalise: false, seam: false, dc: false});
  let d = 0; for (let k = 0; k < 2048; k++) d = Math.max(d, Math.abs(c.data[k] - c2.data[k]));
  assert(d < 2e-3, 'cycles from 0.5 s and 0.73 s are phase-aligned (max diff ' + d.toExponential(1) + ')');
  assert(Math.abs(c.seamJump) < 2e-3, 'loop seam continuous (jump ' + c.seamJump.toExponential(1) + ')');
  const z = WT.extractCycle(y, sr, 0.5, f, {N: 2048, anchor: 'zero', normalise: false, seam: false, dc: false});
  assert(Math.abs(z.data[0]) < 1e-3 && z.data[5] > z.data[0], 'zero anchor starts at a rising zero crossing');

  // Inharmonic test sound (bellae48: lowest partial about 375 Hz, partials at 2.81, 5.22, 5.33, 8.32 × that).
  const b = require('fs').readFileSync(require('path').join(__dirname, '..', '..', 'library', 'test-sounds', 'bellae48.wav'));
  let o = 12, at = 0, len = 0; while (o < b.length) { const id = b.toString('ascii', o, o + 4), sz = b.readUInt32LE(o + 4); if (id === 'data') { at = o + 8; len = sz; break; } o += 8 + sz + (sz & 1); }
  const bx = new Float32Array(len / 2); for (let i = 0; i < bx.length; i++) bx[i] = b.readInt16LE(at + 2 * i) / 32768;
  const bt = await WT.trackPartial(bx, 48000, {fmin: 50, fmax: 1000});
  let near = 0, pitched = 0; for (const v of bt.f0) if (v) { pitched++; if (Math.abs(v - 375) < 4) near++; }
  assert(near / pitched > 0.9, 'lowest strong partial: ' + (100 * near / pitched).toFixed(0) + ' % of pitched frames within 4 Hz of 375 Hz');
  const sn = WT.spectralSnapshot(bx, 48000, 1, WT.f0At(bt, 1), {N: 2048});
  const strong = sn.harmonics.filter(q => q.amp > 0.3).map(q => q.h).join(',');
  assert(strong === '1,3,5,8', 'spectral snapshot rounds the partials to harmonics ' + strong + ' (expected 1,3,5,8)');
  const m = WT.trackManual(bx, 48000, 375.2);
  assert(m.f0[100] === Math.fround(375.2) && m.f0[m.f0.length - 1] === 0, 'manual frequency: fixed value, silence at the end');
  const z0 = WT.zeroCrossing(bx, 48000, 1), z1 = WT.zeroCrossing(bx, z0 + 128, 1), zb = WT.zeroCrossing(bx, z0, -1);
  const rc = WT.extractCycle(bx, 48000, 1, 375.2, {N: 2048, region: {start: z0, end: z1}, normalise: false, seam: false, dc: false});
  assert(zb < z0 && z1 > z0 + 128 && Math.abs(rc.data[0]) < 2e-3 && Math.abs(rc.seamJump) < 2e-3, 'zero-crossing region: starts and closes at zero (' + (z1 - z0).toFixed(1) + ' samples)');

  const w = WT.encodeWav(c.data, 48000, 24, 2048);
  const s = String.fromCharCode(...w.slice(0, 4)) + String.fromCharCode(...w.slice(36, 40));
  assert(s === 'RIFFclm ' && w.length === 44 + 8 + 48 + 2048 * 3, 'WAV 24-bit with clm chunk (' + w.length + ' bytes)');
  const zp = WT.zipStore([{name: 'a.wav', data: w}, {name: 'b.wav', data: w}]);
  assert(zp[0] === 0x50 && zp[1] === 0x4b && zp.length > 2 * w.length, 'ZIP written');
  require('fs').writeFileSync(require('os').tmpdir() + '/wt-test.zip', zp);
})();

// Every frame length offered by the pages (powers of 2, 16 to 4096).
(async () => {
  const sr = 48000, y = new Float32Array(sr), f = 220.5;
  for (let i = 0; i < sr; i++) { const p = 2 * Math.PI * f * i / sr; y[i] = Math.sin(p) + 0.3 * Math.sin(3 * p); }
  let ok = true;
  for (let N = 16; N <= 4096; N *= 2) {
    const c = WT.extractCycle(y, sr, 0.5, f, {N}), s = WT.spectralSnapshot(y, sr, 0.5, f, {N});
    if (c.data.length !== N || s.data.length !== N || !c.data.every(Number.isFinite) || !s.data.every(Number.isFinite)) ok = false;
  }
  assert(ok, 'frame lengths 16 to 4096: period cut and spectral snapshot');
})();
