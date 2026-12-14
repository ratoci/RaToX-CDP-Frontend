// Wavetable cycle extractor: page logic for library/RTXCycles.html and library/RTXCyclesPlus.html. Signal processing is in dsp.js (window.WT).
(function () {
'use strict';
// Two pages share this file: RTXCycles.html (automatic: YIN, period cut) and RTXCyclesPlus.html (detector choice, manual cut,
// spectral snapshot). A control the page does not have reads as its default below, so the automatic page runs the original logic.
const DEFAULTS = {'det-kind': 'yin', xmode: 'cut', mhz: '220', prange: '20', swin: '16', srange: '60', sphase: 'sine'};
const $ = id => document.getElementById(id) || {value: DEFAULTS[id] ?? '', checked: false, textContent: '', hidden: true, dataset: {}};
const S = {buf: null, x: null, sr: 48000, name: '', track: null, view: [0, 1], cursor: 0, bag: [], nextId: 1, cache: new Map(), ctx: null, src: null, region: null, sel: null};
const NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const noteName = f => { const m = 69 + 12 * Math.log2(f / 440), r = Math.round(m), c = Math.round((m - r) * 100); return NOTES[(r % 12 + 12) % 12] + (Math.floor(r / 12) - 1) + (c ? (c > 0 ? ' +' : ' ') + c + 'c' : ''); };
const dur = () => S.x ? S.x.length / S.sr : 1;
const opts = () => ({N: +$('N').value, anchor: $('anchor').value, average: +$('avg').value, seam: $('seam').checked, dc: $('dc').checked, normalise: $('norm').checked,
  mode: $('xmode').value, refine: $('det-kind').value === 'yin', window: +$('swin').value, range: +$('srange').value, phases: $('sphase').value});
// Show only the controls of the chosen detector and extraction mode.
function showFor() {
  const on = new Set([$('det-kind').value, $('xmode').value]);
  document.querySelectorAll('[data-for]').forEach(el => { el.hidden = !on.has(el.dataset.for); });
}
const optKey = () => JSON.stringify(opts());

// ---- loading ----
// Sample rate from a WAV or AIFF header, so that decoding does not resample. Other formats decode at 48 kHz.
function headerRate(ab) {
  const v = new DataView(ab), tag = o => String.fromCharCode(v.getUint8(o), v.getUint8(o + 1), v.getUint8(o + 2), v.getUint8(o + 3));
  try {
    if (tag(0) === 'RIFF' && tag(8) === 'WAVE') for (let o = 12; o + 8 <= v.byteLength;) { const sz = v.getUint32(o + 4, true); if (tag(o) === 'fmt ') return v.getUint32(o + 12, true); o += 8 + sz + (sz & 1); }
    if (tag(0) === 'FORM' && /AIF[FC]/.test(tag(8))) for (let o = 12; o + 8 <= v.byteLength;) { const sz = v.getUint32(o + 4); if (tag(o) === 'COMM') { // 80-bit extended float
      const e = v.getUint16(o + 16) & 0x7fff, m = v.getUint32(o + 18); return Math.round(m * Math.pow(2, e - 16383 - 31)); } o += 8 + sz + (sz & 1); }
  } catch (e) {}
  return 48000;
}
async function loadArrayBuffer(ab, name) {
  const rate = Math.min(384000, Math.max(8000, headerRate(ab)));
  const ctx = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, rate);
  const buf = await ctx.decodeAudioData(ab);
  S.buf = buf; S.name = name; S.sr = buf.sampleRate;
  const ch = $('chan'); ch.innerHTML = '<option value="mix">Mix to mono</option>';
  for (let c = 0; c < buf.numberOfChannels; c++) ch.add(new Option('Channel ' + (c + 1), String(c)));
  $('base').value = name.replace(/\.[^.]+$/, '').replace(/[^\w-]+/g, '_') || 'cycles';
  S.bag = []; S.cache.clear();
  pickChannel();
  $('info').textContent = name + ' · ' + buf.sampleRate + ' Hz · ' + buf.numberOfChannels + ' ch · ' + buf.duration.toFixed(3) + ' s';
  S.view = [0, buf.duration]; S.cursor = Math.min(buf.duration / 2, buf.duration);
  await track();
}
function pickChannel() {
  const b = S.buf, v = $('chan').value;
  if (v === 'mix') {
    const x = new Float32Array(b.length);
    for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); for (let i = 0; i < x.length; i++) x[i] += d[i] / b.numberOfChannels; }
    S.x = x;
  } else S.x = b.getChannelData(+v).slice();
}
async function track() {
  if (!S.x) return;
  $('tstatus').textContent = 'Tracking…';
  const t0 = performance.now();
  const kind = $('det-kind').value, prog = p => { $('tstatus').textContent = 'Tracking… ' + Math.round(p * 100) + ' %'; };
  const range = {fmin: +$('fmin').value, fmax: +$('fmax').value};
  if (kind === 'partial') S.track = await WT.trackPartial(S.x, S.sr, {...range, range: +$('prange').value}, prog);
  else if (kind === 'manual') S.track = WT.trackManual(S.x, S.sr, +$('mhz').value, range);
  else S.track = await WT.trackPitch(S.x, S.sr, {...range, voicing: +$('voicing').value, jump: +$('jump').value}, prog);
  S.region = null;
  let voiced = 0; for (const f of S.track.f0) if (f) voiced++;
  $('tstatus').textContent = S.track.f0.length + ' frames, ' + Math.round(100 * voiced / S.track.f0.length) + ' % pitched, ' + Math.round(performance.now() - t0) + ' ms';
  S.cache.clear();
  if (!WT.f0At(S.track, S.cursor)) { const f = S.track.f0.findIndex(v => v > 0); if (f >= 0) S.cursor = f * S.track.hop + 0.1 * dur(); }
  if (!WT.f0At(S.track, S.cursor)) { const f = S.track.f0.findIndex(v => v > 0); if (f >= 0) S.cursor = f * S.track.hop; }
  drawAll();
}
$('file').onchange = async e => { const f = e.target.files[0]; if (f) await loadArrayBuffer(await f.arrayBuffer(), f.name).catch(err => { $('info').textContent = 'Could not decode ' + f.name + ': ' + err.message; }); };
$('test').onchange = async e => { const n = e.target.value; if (!n) return; const r = await fetch('../library/test-sounds/' + n); await loadArrayBuffer(await r.arrayBuffer(), n); };
$('chan').onchange = () => { pickChannel(); track(); };
$('retrack').onclick = track;
$('det-kind').onchange = () => { showFor(); track(); };
$('mhz').onchange = () => { if ($('det-kind').value === 'manual') track(); };

// ---- cycle extraction (cached per time and settings) ----
// f0 and region default to the current track and the current manual cut; a bag item passes its own.
function cycleAt(t, f0, region) {
  if (!S.track) return null;
  if (f0 === undefined) f0 = WT.f0At(S.track, t);
  if (!f0) return null;
  const o = opts(), snap = o.mode === 'snap';
  if (snap) region = null;
  const key = optKey() + '@' + t + '@' + f0 + (region ? '@' + region.start + '-' + region.end : '');
  if (!S.cache.has(key)) {
    if (S.cache.size > 400) S.cache.clear();
    S.cache.set(key, snap ? WT.spectralSnapshot(S.x, S.sr, t, f0, o) : WT.extractCycle(S.x, S.sr, t, f0, {...o, region}));
  }
  return S.cache.get(key);
}
const current = () => cycleAt(S.cursor, undefined, S.region);
const itemCycle = it => cycleAt(it.t, it.f0, it.region);
function setCursor(t) { S.cursor = t; S.region = null; }

// ---- drawing ----
function fit(cv) {
  const r = cv.getBoundingClientRect(), d = window.devicePixelRatio || 1, w = Math.max(1, Math.round(r.width * d)), h = Math.max(1, Math.round(r.height * d));
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h);
  return {g, w, h, d};
}
const tx = (t, w) => (t - S.view[0]) / (S.view[1] - S.view[0]) * w;
function drawWave(g, w, h, t0, t1, color) {
  const x = S.x, a = t0 * S.sr, b = t1 * S.sr, spp = (b - a) / w, mid = h / 2, amp = h / 2 * 0.95;
  g.strokeStyle = g.fillStyle = color; g.lineWidth = 1;
  if (spp > 2) {
    for (let px = 0; px < w; px++) {
      const i0 = Math.max(0, Math.floor(a + px * spp)), i1 = Math.min(x.length, Math.ceil(a + (px + 1) * spp));
      let lo = 0, hi = 0; for (let i = i0; i < i1; i++) { const v = x[i]; if (v < lo) lo = v; if (v > hi) hi = v; }
      g.fillRect(px, mid - hi * amp, 1, Math.max(1, (hi - lo) * amp));
    }
  } else {
    g.beginPath();
    for (let i = Math.max(0, Math.floor(a) - 1); i <= Math.min(x.length - 1, Math.ceil(b) + 1); i++) { const px = (i - a) / spp, py = mid - x[i] * amp; i === Math.floor(a) - 1 || i === 0 ? g.moveTo(px, py) : g.lineTo(px, py); }
    g.stroke();
    if (spp < 0.15) for (let i = Math.max(0, Math.ceil(a)); i <= Math.min(x.length - 1, b); i++) g.fillRect((i - a) / spp - 1.5, mid - x[i] * amp - 1.5, 3, 3);
  }
}
function drawAll() { drawOverview(); drawDetail(); drawPitch(); drawCycle(); drawBag(); }
function drawOverview() {
  const {g, w, h} = fit($('ov')); if (!S.x) return;
  drawWave(g, w, h, 0, dur(), '#7fa79a');
  const a = S.view[0] / dur() * w, b = S.view[1] / dur() * w;
  g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(a, 0, Math.max(2, b - a), h);
  g.fillStyle = '#ad4b2e'; g.fillRect(S.cursor / dur() * w - 1, 0, 2, h);
}
function bagMarks(g, w, h) {
  g.fillStyle = '#e0b354';
  for (const it of S.bag) { const p = tx(it.t, w); if (p >= -2 && p <= w + 2) g.fillRect(p - 1, h - 9 * (window.devicePixelRatio || 1), 2, 9 * (window.devicePixelRatio || 1)); }
}
function drawDetail() {
  const {g, w, h} = fit($('det')); if (!S.x) return;
  const c = current();
  if (S.sel) { const a = tx(S.sel[0], w), b = tx(S.sel[1], w); g.fillStyle = 'rgba(53,105,129,.45)'; g.fillRect(a, 0, Math.max(1, b - a), h); }
  if (c) {
    const snap = !!c.harmonics, avg = snap || S.region ? 1 : +$('avg').value, s0 = c.start - Math.floor((avg - 1) / 2) * c.period;
    const len = snap ? c.window : avg * c.period, a = tx(s0 / S.sr, w), b = tx((s0 + len) / S.sr, w);
    g.fillStyle = snap ? 'rgba(173,75,46,.22)' : 'rgba(173,75,46,.38)'; g.fillRect(a, 0, Math.max(1, b - a), h);
  }
  g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(0, h / 2, w, 1);
  drawWave(g, w, h, S.view[0], S.view[1], '#a9d3c4');
  g.fillStyle = '#ad4b2e'; g.fillRect(tx(S.cursor, w) - 1, 0, 2, h);
  bagMarks(g, w, h);
  const span = S.view[1] - S.view[0];
  $('vinfo').textContent = S.view[0].toFixed(3) + ' – ' + S.view[1].toFixed(3) + ' s' + (c ? ' · ' + (span / (c.period / S.sr)).toFixed(1) + ' cycles visible' : '');
}
function drawPitch() {
  const {g, w, h, d} = fit($('pit')); if (!S.track) return;
  const lo = Math.log2(S.track.fmin), hi = Math.log2(S.track.fmax), y = f => h - (Math.log2(f) - lo) / (hi - lo) * h;
  g.font = (10 * d) + 'px ui-monospace,monospace'; g.textBaseline = 'middle';
  for (let m = 12; m < 120; m += 12) { const f = 440 * Math.pow(2, (m - 69) / 12); if (f < S.track.fmin || f > S.track.fmax) continue;
    g.fillStyle = '#e2e3d8'; g.fillRect(0, y(f), w, 1); g.fillStyle = '#7b8a83'; g.fillText('C' + (m / 12 - 1) + ' ' + Math.round(f), 4 * d, y(f) - 6 * d); }
  const tr = S.track, f0 = Math.max(0, Math.floor(S.view[0] / tr.hop)), f1 = Math.min(tr.f0.length - 1, Math.ceil(S.view[1] / tr.hop));
  const step = Math.max(1, Math.floor((f1 - f0) / w));
  for (let f = f0; f <= f1; f += step) {
    if (!tr.f0[f]) continue;
    g.fillStyle = 'rgba(53,105,129,' + (0.15 + 0.85 * tr.conf[f]).toFixed(2) + ')';
    g.fillRect(tx(f * tr.hop, w) - 1.5 * d, y(tr.f0[f]) - 1.5 * d, 3 * d, 3 * d);
  }
  g.fillStyle = '#ad4b2e'; g.fillRect(tx(S.cursor, w) - 1, 0, 2, h);
  bagMarks(g, w, h);
}
function drawLoop(cv, data, two) {
  const {g, w, h} = fit(cv), n = data.length, reps = two ? 2 : 1, mid = h / 2, amp = h / 2 * 0.9;
  g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(0, mid, w, 1);
  if (two) { g.setLineDash([4, 4]); g.strokeStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke(); g.setLineDash([]); }
  g.strokeStyle = '#a9d3c4'; g.lineWidth = Math.max(1, (window.devicePixelRatio || 1) * (two ? 1.5 : 1)); g.beginPath();
  for (let px = 0; px <= w; px++) { const k = Math.min(n * reps - 1, Math.floor(px / w * n * reps)), v = data[k % n]; px ? g.lineTo(px, mid - v * amp) : g.moveTo(px, mid - v * amp); }
  g.stroke();
}
function drawCycle() {
  const c = current();
  showRegion(c);
  if (!c) { fit($('cyc')); $('cread').textContent = S.track ? 'No pitch at ' + S.cursor.toFixed(3) + ' s (unpitched or silent). Choose another moment.' : ''; return; }
  drawLoop($('cyc'), c.data, true);
  const fi = Math.round(S.cursor / S.track.hop), conf = S.track.conf[Math.min(fi, S.track.conf.length - 1)];
  $('cread').textContent = 'time ' + S.cursor.toFixed(4) + ' s · f₀ ' + c.f0.toFixed(2) + ' Hz (' + noteName(c.f0) + ') · period ' + c.period.toFixed(2) +
    ' samples · confidence ' + conf.toFixed(2) + (c.harmonics
      ? ' · harmonics used ' + c.harmonics.length + ': ' + c.harmonics.slice(0, 8).map(q => q.h + ' ← ' + Math.round(q.main) + ' Hz (' + (20 * Math.log10(q.amp)).toFixed(0) + ' dB' + (q.from.length > 1 ? ', ' + q.from.length + ' peaks' : '') + ')').join(', ') + (c.harmonics.length > 8 ? ' …' : '')
      : ' · seam jump before correction ' + (c.seamJump / (c.peak || 1) * 100).toFixed(2) + ' % of peak' + (S.region ? ' · manual start/end' : ''));
}

// ---- bag ----
function addToBag(t, region) {
  const f0 = S.track ? WT.f0At(S.track, t) : 0; if (!f0) return false;
  S.bag.push({id: S.nextId++, t, f0, region: region && $('xmode').value === 'cut' ? {...region} : null, label: '', on: true}); return true;
}
function drawBag() {
  const ul = $('bag'); ul.innerHTML = '';
  S.bag.forEach((it, i) => {
    const c = itemCycle(it), li = document.createElement('li');
    li.innerHTML = '<input type="checkbox" title="In the wavetable"' + (it.on ? ' checked' : '') + '><span class="mono">' + String(i + 1).padStart(2, '0') + ' · ' +
      it.t.toFixed(3) + ' s · ' + (it.region ? 'manual cut · ' : '') + (c ? c.f0.toFixed(1) + ' Hz ' + noteName(c.f0) : '—') + '</span><canvas class="canvas"></canvas>' +
      '<input type="text" placeholder="label">' +
      '<button data-a="go" title="Show in waveform">Show</button><button data-a="play">Play</button><button data-a="up">▲</button><button data-a="down">▼</button><button data-a="wav">WAV</button><button data-a="del">✕</button>';
    ul.appendChild(li);
    if (c) drawLoop(li.querySelector('canvas'), c.data, false);
    li.querySelector('input[type=checkbox]').onchange = e => { it.on = e.target.checked; drawPreview(); };
    const lab = li.querySelector('input[type=text]'); lab.value = it.label; lab.oninput = () => { it.label = lab.value; };
    li.querySelectorAll('button').forEach(b => b.onclick = () => {
      const a = b.dataset.a;
      if (a === 'go') { setCursor(it.t); S.region = it.region ? {...it.region} : null; centreOn(it.t); drawAll(); return; }
      if (a === 'play') return c && playLoop(c.data, c.f0);
      if (a === 'wav') return c && download(WT.encodeWav(c.data, outSr(), +$('bits').value, $('clm').checked ? c.data.length : 0), fileName(it, i));
      if (a === 'del') S.bag.splice(i, 1);
      if (a === 'up' && i > 0) S.bag.splice(i - 1, 0, S.bag.splice(i, 1)[0]);
      if (a === 'down' && i < S.bag.length - 1) S.bag.splice(i + 1, 0, S.bag.splice(i, 1)[0]);
      drawAll();
    });
  });
  drawPreview();
  const n = ticked().length;
  $('xinfo').textContent = S.bag.length + ' in the bag, ' + n + ' ticked' + (n ? ' · wavetable ' + n + ' × ' + $('N').value + ' = ' + n * +$('N').value + ' samples' : '');
}
const ticked = () => S.bag.filter(it => it.on).map(it => ({it, c: itemCycle(it)})).filter(o => o.c);
function drawPreview() {
  const {g, w, h, d} = fit($('prev')), fr = ticked();
  if (!fr.length) return;
  const n = fr.length, dx = Math.min(w * 0.25 / n, 40 * d), dy = Math.min(h * 0.45 / n, 24 * d), fw = w - dx * (n - 1) - 10 * d, amp = Math.min(h * 0.22, 60 * d);
  for (let j = n - 1; j >= 0; j--) {
    const data = fr[j].c.data, ox = 5 * d + dx * j, oy = h - amp - 8 * d - dy * (n - 1 - j);
    g.strokeStyle = j === 0 ? '#ad4b2e' : 'rgba(23,45,49,' + (0.25 + 0.6 * (1 - j / n)).toFixed(2) + ')'; g.lineWidth = d; g.beginPath();
    for (let px = 0; px <= fw; px += 1) { const v = data[Math.min(data.length - 1, Math.floor(px / fw * data.length))]; px ? g.lineTo(ox + px, oy - v * amp) : g.moveTo(ox + px, oy - v * amp); }
    g.stroke();
  }
}
$('add').onclick = () => { addToBag(S.cursor, S.region); drawAll(); };
$('spread').onclick = () => {
  const n = Math.max(2, +$('nspread').value), [a, b] = S.view;
  for (let k = 0; k < n; k++) { const t = a + (b - a) * (k + 0.5) / n; addToBag(t); }
  drawAll();
};
$('all').onclick = () => { S.bag.forEach(it => it.on = true); drawAll(); };
$('none').onclick = () => { S.bag.forEach(it => it.on = false); drawAll(); };
$('sortt').onclick = () => { S.bag.sort((p, q) => p.t - q.t); drawAll(); };
$('clear').onclick = () => { if (S.bag.length && confirm('Remove all ' + S.bag.length + ' frames from the bag?')) { S.bag = []; drawAll(); } };
['N', 'anchor', 'avg', 'seam', 'dc', 'norm', 'swin', 'srange', 'sphase'].forEach(id => $(id).onchange = drawAll);
$('xmode').onchange = () => { showFor(); drawAll(); };

// ---- manual cycle start and end (rising zero crossings) ----
function showRegion(c) {
  const r = S.region || (c && !c.harmonics ? {start: c.start, end: c.start + c.period} : null);
  $('rinfo').textContent = r ? (S.region ? 'manual · ' : 'automatic · ') + (r.end - r.start).toFixed(2) + ' samples = ' + (S.sr / (r.end - r.start)).toFixed(2) + ' Hz' : '';
}
function moveEdge(edge, dir) {
  const c = current(); if (!c || c.harmonics) return;
  const r = S.region ? {...S.region} : {start: c.start, end: c.start + c.period};
  const z = WT.zeroCrossing(S.x, r[edge], dir);
  if (z === null) return;
  r[edge] = z;
  if (r.end - r.start < 4) return;
  S.region = r; drawAll();
}
$('s-prev').onclick = () => moveEdge('start', -1); $('s-next').onclick = () => moveEdge('start', 1);
$('e-prev').onclick = () => moveEdge('end', -1); $('e-next').onclick = () => moveEdge('end', 1);
$('r-snap').onclick = () => {
  const c = current(); if (!c || c.harmonics) return;
  const r = S.region || {start: c.start, end: c.start + c.period}, near = p => {
    const a = WT.zeroCrossing(S.x, p + 1e-3, -1), b = WT.zeroCrossing(S.x, p - 1e-3, 1);
    return a === null ? b : b === null ? a : (p - a <= b - p ? a : b);
  };
  const s0 = near(r.start), e0 = near(r.end);
  if (s0 !== null && e0 !== null && e0 - s0 >= 4) { S.region = {start: s0, end: e0}; drawAll(); }
};
$('r-auto').onclick = () => { S.region = null; drawAll(); };
['bits', 'osr', 'clm'].forEach(id => $(id).onchange = drawBag);

// ---- export ----
const outSr = () => $('osr').value === 'src' ? S.sr : +$('osr').value;
const fileName = (it, i) => $('base').value + '_' + String(i + 1).padStart(2, '0') + (it.label ? '_' + it.label.replace(/[^\w-]+/g, '_') : '') + '_' + it.t.toFixed(3) + 's.wav';
function download(bytes, name, type = 'audio/wav') {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([bytes], {type})); a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
$('xsingle').onclick = () => {
  const files = [];
  S.bag.forEach((it, i) => { if (!it.on) return; const c = itemCycle(it); if (c) files.push({name: fileName(it, i), data: WT.encodeWav(c.data, outSr(), +$('bits').value, $('clm').checked ? c.data.length : 0)}); });
  if (files.length) download(WT.zipStore(files), $('base').value + '_cycles.zip', 'application/zip');
};
$('xtable').onclick = () => {
  const fr = ticked(); if (!fr.length) return;
  const N = +$('N').value, all = new Float32Array(N * fr.length);
  fr.forEach((o, j) => all.set(o.c.data, j * N));
  download(WT.encodeWav(all, outSr(), +$('bits').value, $('clm').checked ? N : 0), $('base').value + '_wt_' + fr.length + 'x' + N + '.wav');
};

// ---- audio ----
function audio() { if (!S.ctx) S.ctx = new (window.AudioContext || window.webkitAudioContext)(); if (S.ctx.state === 'suspended') S.ctx.resume(); return S.ctx; }
function play(samples, sr) {
  const ctx = audio(); if (S.src) try { S.src.stop(); } catch (e) {}
  const b = ctx.createBuffer(1, samples.length, sr); b.getChannelData(0).set(samples);
  const s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination); s.start(); S.src = s;
}
function fade(out, sr) { const f = Math.min(out.length >> 1, Math.round(0.01 * sr)); for (let i = 0; i < f; i++) { out[i] *= i / f; out[out.length - 1 - i] *= i / f; } return out; }
function playLoop(data, f0) { // table read with linear interpolation at the original pitch
  const sr = audio().sampleRate, out = new Float32Array(Math.round(1.2 * sr)), n = data.length, inc = f0 * n / sr;
  let p = 0; for (let i = 0; i < out.length; i++) { const k = Math.floor(p), fr = p - k; out[i] = 0.5 * (data[k % n] * (1 - fr) + data[(k + 1) % n] * fr); p = (p + inc) % n; }
  play(fade(out, sr), sr);
}
function playFrames(frames, f0) { // each frame for 0.4 s, short crossfades between frames, no interpolation
  const sr = audio().sampleRate, seg = Math.round(0.4 * sr), out = new Float32Array(seg * frames.length), n = frames[0].length, inc = f0 * n / sr, xf = Math.round(0.02 * sr);
  let p = 0;
  for (let i = 0; i < out.length; i++) {
    const j = Math.floor(i / seg), into = i - j * seg, k = Math.floor(p), fr = p - k;
    const rd = d => d[k % n] * (1 - fr) + d[(k + 1) % n] * fr;
    let v = rd(frames[j]);
    if (into < xf && j > 0) { const a = into / xf; v = v * a + rd(frames[j - 1]) * (1 - a); }
    out[i] = 0.5 * v; p = (p + inc) % n;
  }
  play(fade(out, sr), sr);
}
$('playc').onclick = () => { const c = current(); if (c) playLoop(c.data, c.f0); };
function playRange(a, b) { if (!S.x) return; const i = Math.max(0, Math.round(a * S.sr)), j = Math.min(S.x.length, Math.round(b * S.sr)); if (j - i > 8) play(fade(S.x.slice(i, j), S.sr), S.sr); }
$('playsel').onclick = () => S.sel ? playRange(S.sel[0], S.sel[1]) : playRange(S.view[0], S.view[1]);
$('playall').onclick = () => playRange(0, dur());
$('stop').onclick = () => { if (S.src) try { S.src.stop(); } catch (e) {} };
$('plays').onclick = () => { if (!S.x) return; const a = Math.max(0, Math.round((S.cursor - 0.3) * S.sr)), seg = S.x.slice(a, a + Math.round(0.6 * S.sr)); play(fade(seg, S.sr), S.sr); };
$('playwt').onclick = () => { const fr = ticked(); if (fr.length) playFrames(fr.map(o => o.c.data), fr[0].c.f0); };

// ---- view: zoom, pan, cursor ----
function setView(a, b) {
  const D = dur(), minSpan = Math.min(D, 64 / S.sr);
  let span = Math.max(minSpan, Math.min(D, b - a)); a = Math.max(0, Math.min(D - span, a)); S.view = [a, a + span];
}
function zoom(f, at) { const [a, b] = S.view, c = at ?? (S.cursor >= a && S.cursor <= b ? S.cursor : (a + b) / 2); setView(c - (c - a) * f, c + (b - c) * f); drawAll(); }
function centreOn(t) { const s = S.view[1] - S.view[0]; setView(t - s / 2, t + s / 2); }
$('zin').onclick = () => zoom(0.5); $('zout').onclick = () => zoom(2);
$('zfit').onclick = () => { setView(0, dur()); drawAll(); };
$('zcyc').onclick = () => { const c = current(), P = c ? c.period / S.sr : 0.01; setView(S.cursor - 4 * P, S.cursor + 4 * P); drawAll(); };
function pointerView(cv) {
  let down = null;
  const timeAt = e => { const r = cv.getBoundingClientRect(); return S.view[0] + (e.clientX - r.left) / r.width * (S.view[1] - S.view[0]); };
  cv.addEventListener('pointerdown', e => { down = {x: e.clientX, v: S.view.slice(), moved: false, sel: e.shiftKey ? timeAt(e) : null}; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => {
    if (!down) return; const dx = e.clientX - down.x; if (Math.abs(dx) > 3) down.moved = true;
    if (down.moved && down.sel !== null) { const t = Math.max(0, Math.min(dur(), timeAt(e))); S.sel = [Math.min(down.sel, t), Math.max(down.sel, t)]; drawAll(); return; }
    if (down.moved) { const sp = down.v[1] - down.v[0], r = cv.getBoundingClientRect(); setView(down.v[0] - dx / r.width * sp, down.v[1] - dx / r.width * sp); drawAll(); }
  });
  cv.addEventListener('pointerup', e => {
    if (down && !down.moved) { if (down.sel !== null) S.sel = null; else setCursor(timeAt(e)); drawAll(); }
    down = null;
  });
  cv.addEventListener('wheel', e => {
    e.preventDefault(); const r = cv.getBoundingClientRect(), sp = S.view[1] - S.view[0];
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { setView(S.view[0] + e.deltaX / r.width * sp, S.view[1] + e.deltaX / r.width * sp); drawAll(); return; }
    zoom(Math.exp(e.deltaY * 0.004), S.view[0] + (e.clientX - r.left) / r.width * sp);
  }, {passive: false});
}
pointerView($('det')); pointerView($('pit'));
(() => { const cv = $('ov'); let drag = false;
  const go = e => { const r = cv.getBoundingClientRect(); centreOn((e.clientX - r.left) / r.width * dur()); drawAll(); };
  cv.addEventListener('pointerdown', e => { drag = true; cv.setPointerCapture(e.pointerId); go(e); });
  cv.addEventListener('pointermove', e => drag && go(e)); cv.addEventListener('pointerup', () => drag = false); })();
document.addEventListener('keydown', e => {
  if (!S.x || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || e.metaKey || e.ctrlKey) return;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    const c = current(), P = c ? c.period / S.sr : 0.005;
    setCursor(Math.max(0, Math.min(dur(), S.cursor + (e.key === 'ArrowRight' ? P : -P))));
    if (S.cursor < S.view[0] || S.cursor > S.view[1]) centreOn(S.cursor);
    drawAll(); e.preventDefault();
  } else if (e.key === 'a' || e.key === 'A') { addToBag(S.cursor, S.region); drawAll(); }
});
window.addEventListener('resize', drawAll);
showFor();
window.WTApp = S; // for tests
})();
