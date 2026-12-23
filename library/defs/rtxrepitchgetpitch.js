// RTX REPITCH GETPITCH · RTX tool page (library/RTXRepitchGetpitch.html). Not a faithful CDP page.
// Three pitch traces of one sound on one spectrogram, an edited trace built from them, and export as a CDP binary pitch file.
//   CDP            housekeep chans 4 in.wav mono.wav (stereo sources only) · pvoc anal 1 mono.wav in.ana -cN -oM ·
//                  repitch getpitch 1 in.ana tone.ana cdp.frq -lL -hH [-a]   (harmonic matching, dev/repitch/repitch.c)
//   YIN            WT.trackPitch (wavetable/dsp.js, as in RTX Cycles+): periodicity, candidate dips + Viterbi path
//   Partial        WT.trackPartial (wavetable/dsp.js): lowest tonal spectral peak within a dB range of the strongest
// Everything is held on CDP's window grid: window i of the pvoc analysis, i / arate seconds in CDP's own time convention.
// The own detectors are sampled at i / arate + offset; the offset aligns their time base with CDP's windows (pvoc's
// first window is centred before time 0) and is found by matching the YIN trace with CDP's trace.
// Pitch values follow CDP (include/globcon.h): Hz, −1 no pitch (NOT_PITCH), −2 no sound (NOT_SOUND).
// The .frq export keeps the RIFF fmt and LIST/adtl "sfif" property chunks CDP wrote for this analysis (cdp2k/writedata.c
// headwrite, PITCH_OUT: orig channels, original sampsize, original sample rate, arate, analwinlen, decfactor,
// "is a pitch file") and replaces the float data, one value per window. CDP's PEAK and cue chunks (written because the
// worker names its output .wav) are left out, as in a file that repitch getpitch writes under a .frq name.
// Spectrogram: own STFT (4096-point Hann). Display, editing and listening are own code; nothing here changes shared code.
(() => {
  const $ = id => document.getElementById(id);
  const {el, parseWave, download, clamp} = CDP.util;
  const NOT_PITCH = -1, NOT_SOUND = -2;
  const INK = {cdp: '#ffb347', yin: '#4fc3f7', partial: '#e57bd8', edit: '#fff36b'};
  const LABEL = {cdp: 'CDP', yin: 'YIN', partial: 'Partial', edit: 'Edited'};
  const NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  const midiOf = hz => 69 + 12 * Math.log2(hz / 440), hzOf = m => 440 * 2 ** ((m - 69) / 12);
  // Note name with the deviation in cents.
  function noteName(hz) {
    const m = midiOf(hz), r = Math.round(m), c = Math.round((m - r) * 100);
    return NAMES[(r % 12 + 12) % 12] + (Math.floor(r / 12) - 1) + (c ? (c > 0 ? ' +' : ' −') + Math.abs(c) + '¢' : '');
  }
  const hzText = v => v > 0 ? v.toFixed(v < 100 ? 2 : 1) + ' Hz ' + noteName(v) : v === NOT_SOUND ? 'no sound' : 'no pitch';
  const status = t => { $('status').textContent = t; };

  // ------------------------------------------------------------ state
  const S = {
    name: '', bytes: null, mono: null, w: null, stereo: false, run: 0,
    cdp: null,          // {raw, parsed, frames, rate (windows/s), fmt, list, cmds}
    tracks: {},         // own detector results (WT shape)
    series: {},         // cdp, yin, partial: Float32Array on the CDP grid
    edit: null, undo: [], redo: [],
    offset: 0, offsetNote: '', sel: null, view: null, spec: null, tool: 'select', cursor: null
  };
  const N = () => S.cdp ? S.cdp.frames : 0, AR = () => S.cdp ? S.cdp.rate : 1;
  const tOf = i => i / AR() + S.offset;                     // real time of window i
  const iOf = t => clamp(Math.round((t - S.offset) * AR()), 0, Math.max(0, N() - 1));

  // ------------------------------------------------------------ loading and analysis
  async function load(bytes, name) {
    let w;
    try { w = parseWave(bytes); } catch (e) { status(e.message); return; }
    stopPlay();
    Object.assign(S, {name, bytes, stereo: w.channels > 1, cdp: null, tracks: {}, series: {}, edit: null, undo: [], redo: [], sel: null, view: null, spec: null});
    $('info').textContent = name + ' · ' + w.rate + ' Hz · ' + w.channels + ' ch · ' + w.d.toFixed(3) + ' s';
    try {
      if (S.stereo) { status('Mixing to mono with housekeep chans 4…'); S.mono = (await CDP.batch(['housekeep'], [['chans', '4', '/in.wav', '/out.wav']], {'/in.wav': bytes}).done)[0].bytes; }
      else S.mono = bytes;
      S.w = parseWave(S.mono);
    } catch (e) { status('housekeep chans 4 failed: ' + e.message); return; }
    $('analyse').disabled = false;
    await spectrogram();
    await analyse();
  }
  function settings() {
    const nyq8 = S.w.rate / 2 / 8;      // repitch getpitch: -l and -h from 10 Hz to nyquist / 8 (tklib1.c, case PITCH)
    let lo = clamp(+$('fmin').value || 50, 10, nyq8), hi = clamp(+$('fmax').value || 1200, 10, nyq8);
    if (hi <= lo) hi = Math.min(nyq8, lo * 2);
    return {lo, hi, cdpLo: lo, cdpHi: Math.min(hi, nyq8), points: $('points').value, overlap: $('overlap').value, alt: $('alt').checked,
      gate: +$('gate').value || 50, voicing: +$('voicing').value || .3, range: +$('range').value || 20};
  }
  // Runs the three pitch methods: CDP's GETPITCH, YIN and the lowest strong partial.
  async function analyse() {
    if (!S.w) return;
    const run = ++S.run, o = settings(), num = x => String(+x.toFixed(3));
    $('analyse').disabled = true;
    try {
      status('CDP: pvoc anal 1 -c' + o.points + ' -o' + o.overlap + '…');
      const ana = (await CDP.batch(['pvoc'], [['anal', '1', '/in.wav', '/out.wav', '-c' + o.points, '-o' + o.overlap]], {'/in.wav': S.mono}).done)[0].bytes;
      if (run !== S.run) return;
      status('CDP: repitch getpitch 1…');
      const flags = ['-l' + num(o.cdpLo), '-h' + num(o.cdpHi), ...(o.alt ? ['-a'] : [])];
      const raw = (await CDP.batch(['repitch'], [['getpitch', '1', '/in.wav', '/tone.ana', '/out.wav', ...flags]], {'/in.wav': ana}).done)[0].bytes;
      if (run !== S.run) return;
      const parsed = CDP_PITCH_DATA.parse(raw), chunks = riffChunks(raw);
      const stem = safeStem();
      S.cdp = {raw, parsed, frames: parsed.frames, rate: parsed.frameRate, fmt: chunks.find(c => c.id === 'fmt '), list: chunks.find(c => c.id === 'LIST'),
        cmds: [...(S.stereo ? ['housekeep chans 4 ' + quote(S.name) + ' ' + stem + '-mono.wav'] : []),
          'pvoc anal 1 ' + (S.stereo ? stem + '-mono.wav' : quote(S.name)) + ' ' + stem + '.ana -c' + o.points + ' -o' + o.overlap,
          'repitch getpitch 1 ' + stem + '.ana ' + stem + '-tone.ana ' + stem + '-cdp.frq ' + flags.join(' ')]};
      S.series.cdp = Float32Array.from(parsed.values);
      const opt = {fmin: o.lo, fmax: o.hi, hop: Math.max(1 / S.cdp.rate, S.w.d / 6000), gate: o.gate};
      status('YIN…');
      S.tracks.yin = await WT.trackPitch(S.w.samples, S.w.rate, {...opt, voicing: o.voicing}, f => status('YIN ' + Math.round(f * 100) + ' %'));
      if (run !== S.run) return;
      status('Lowest strong partial…');
      S.tracks.partial = await WT.trackPartial(S.w.samples, S.w.rate, {...opt, range: o.range}, f => status('Lowest strong partial ' + Math.round(f * 100) + ' %'));
      if (run !== S.run) return;
      autoOffset();
      if (!S.edit || S.edit.length !== N()) { S.edit = Float32Array.from(S.series.yin); S.undo = []; S.redo = []; }
      if (!S.view) fitView();
      status('Analysed: ' + N() + ' windows of ' + (1000 / AR()).toFixed(2) + ' ms · own traces shifted ' + (S.offset * 1000).toFixed(1) + ' ms (' + S.offsetNote + ') · the edited trace starts as a copy of YIN.');
    } catch (e) { if (run === S.run) status('Analysis failed: ' + e.message); }
    finally { if (run === S.run) $('analyse').disabled = false; }
    refresh();
  }
  // Own detector track sampled on the CDP grid: Hz where pitched, −2 where the frame is below the silence gate, else −1.
  function sample(track) {
    const out = new Float32Array(N()), gate = Math.pow(10, -(+$('gate').value || 50) / 10);
    let loud = 0; for (const e of track.energy) if (e > loud) loud = e;
    for (let i = 0; i < out.length; i++) {
      const t = i / AR() + S.offset, f = WT.f0At(track, t);
      if (f > 0) { out[i] = f; continue; }
      const e = track.energy[clamp(Math.round(t / track.hop), 0, track.energy.length - 1)];
      out[i] = e <= loud * gate ? NOT_SOUND : NOT_PITCH;
    }
    return out;
  }
  function resample() { for (const k of ['yin', 'partial']) if (S.tracks[k]) S.series[k] = sample(S.tracks[k]); }
  // Time of CDP's window i in the sound: pvoc anal's window k is centred near k × decfactor − analwinlen / 2 + decfactor / 2
  // samples (pvoc.c starts the input time at −analwinlen / 2). Measured on a harmonic tone with vibrato against YIN, this
  // model was within one window for -c1024 to -c4096 and -o1 to -o3. "Align automatically" then refines it within ±2
  // windows (0.1 ms steps) where YIN and CDP agree within a semitone on at least a third of CDP's pitched windows.
  function modelOffset() {
    const p = S.cdp.parsed, rate = S.w.rate;
    return p.window && p.hop ? (-p.window / 2 + p.hop / 2) / rate : 0;
  }
  // Finds the time offset between CDP's trace and YIN by the best agreement.
  function autoOffset() {
    const cdp = S.series.cdp, yin = S.tracks.yin, base = modelOffset(), span = 2 / AR();
    let best = base, score = Infinity, pitched = 0;
    for (let i = 1; i < cdp.length; i++) if (cdp[i] > 0) pitched++;
    if (cdp && yin) for (let off = base - span; off <= base + span; off += .0001) {
      let sum = 0, n = 0;
      for (let i = 1; i < cdp.length; i++) {
        if (!(cdp[i] > 0)) continue;
        const f = WT.f0At(yin, i / AR() + off); if (!(f > 0)) continue;
        const d = Math.abs(12 * Math.log2(f / cdp[i])); if (d < 1) { sum += d; n++; }
      }
      if (n >= Math.max(10, pitched / 3) && sum / n < score) { score = sum / n; best = off; }
    }
    S.offset = best; $('offset').value = (best * 1000).toFixed(1);
    S.offsetNote = score < Infinity ? 'aligned on YIN' : 'pvoc window model (too few matching windows to refine)';
    resample();
  }

  // ------------------------------------------------------------ spectrogram (own STFT)
  async function spectrogram() {
    const x = S.w.samples, sr = S.w.rate, n = 4096, hop = Math.max(128, Math.ceil(x.length / 4000)), cols = Math.max(1, Math.ceil(x.length / hop));
    const kmax = Math.min(n / 2, Math.ceil(Math.min(sr / 2, 12000) * n / sr)), data = new Uint8Array(cols * kmax);
    const re = new Float64Array(n), im = new Float64Array(n), win = new Float64Array(n), mag = new Float32Array(cols * kmax);
    for (let i = 0; i < n; i++) win[i] = .5 - .5 * Math.cos(2 * Math.PI * i / n);
    let top = 0;
    for (let c = 0; c < cols; c++) {
      re.fill(0); im.fill(0);
      const start = c * hop - n / 2;
      for (let i = 0; i < n; i++) { const j = start + i; re[i] = j >= 0 && j < x.length ? x[j] * win[i] : 0; }
      WT.fft(re, im, false);
      for (let k = 0; k < kmax; k++) { const m = Math.hypot(re[k], im[k]); mag[c * kmax + k] = m; if (m > top) top = m; }
      if (c % 200 === 199) { status('Spectrogram ' + Math.round(c / cols * 100) + ' %'); await new Promise(r => setTimeout(r, 0)); }
    }
    for (let i = 0; i < mag.length; i++) data[i] = mag[i] > 0 ? clamp(Math.round(255 * (1 + Math.log10(mag[i] / top) / 4.5)), 0, 255) : 0;   // 90 dB
    S.spec = {data, cols, kmax, hop, n, sr, image: null, key: ''};
  }

  // ------------------------------------------------------------ view
  // view: {t0, t1, f0, f1}: time in seconds, frequency in Hz (logarithmic axis).
  const PAD = {l: 48, r: 44, t: 6, b: 18};
  // Shows the whole sound and a pitch range around the traces.
  function fitView() {
    const d = S.w.d; let lo = Infinity, hi = 0;
    for (const k of ['cdp', 'yin', 'partial']) for (const v of S.series[k] || []) if (v > 0) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
    if (!(hi > 0)) { lo = 80; hi = 800; }
    S.view = {t0: 0, t1: d, f0: Math.max(20, lo / 1.6), f1: Math.min(S.w.rate / 2, Math.max(hi * 4, lo * 8))};
  }
  // Conversion between time and frequency and the pixels of the view.
  function geom(canvas) {
    const w = canvas.clientWidth, h = canvas.clientHeight, v = S.view, pw = w - PAD.l - PAD.r, ph = h - PAD.t - PAD.b;
    const L0 = Math.log(v.f0), L1 = Math.log(v.f1);
    return {w, h, pw, ph,
      x: t => PAD.l + (t - v.t0) / (v.t1 - v.t0) * pw, t: x => v.t0 + (x - PAD.l) / pw * (v.t1 - v.t0),
      y: f => PAD.t + (L1 - Math.log(f)) / (L1 - L0) * ph, f: y => Math.exp(L1 - (y - PAD.t) / ph * (L1 - L0))};
  }
  // Zooms in time around a point.
  function zoomTime(factor, at) {
    const v = S.view, d = S.w.d, c = at ?? (v.t0 + v.t1) / 2;
    let span = clamp((v.t1 - v.t0) * factor, Math.max(.02, 8 / AR()), d), t0 = c - (c - v.t0) * span / (v.t1 - v.t0);
    t0 = clamp(t0, 0, d - span); v.t0 = t0; v.t1 = t0 + span; refresh();
  }
  // Zooms in pitch around a point.
  function zoomPitch(factor, at) {
    const v = S.view, top = S.w.rate / 2, c = Math.log(at ?? Math.sqrt(v.f0 * v.f1));
    let L0 = Math.log(v.f0), L1 = Math.log(v.f1), span = clamp((L1 - L0) * factor, Math.log(2) / 4, Math.log(top / 15));
    L0 = c - (c - L0) * span / (L1 - L0); L0 = clamp(L0, Math.log(15), Math.log(top) - span);
    v.f0 = Math.exp(L0); v.f1 = Math.exp(L0 + span); refresh();
  }
  function pan(dt) { const v = S.view, span = v.t1 - v.t0; v.t0 = clamp(v.t0 + dt, 0, S.w.d - span); v.t1 = v.t0 + span; refresh(); }

  // The spectrogram image for the current view; kept until the view changes.
  function specImage(g) {
    const sp = S.spec, v = S.view, W = Math.max(1, Math.round(g.pw)), H = Math.max(1, Math.round(g.ph));
    const key = [v.t0, v.t1, v.f0, v.f1, W, H].join();
    if (sp.key === key) return sp.image;
    const img = new ImageData(W, H), rows = new Float32Array(H);
    for (let y = 0; y < H; y++) rows[y] = g.f(PAD.t + y + .5) * sp.n / sp.sr;
    for (let x = 0; x < W; x++) {
      const c = clamp(Math.round(g.t(PAD.l + x + .5) * sp.sr / sp.hop), 0, sp.cols - 1), base = c * sp.kmax;
      for (let y = 0; y < H; y++) {
        const b = rows[y], k = Math.floor(b), fr = b - k;
        const v8 = k + 1 < sp.kmax ? sp.data[base + k] * (1 - fr) + sp.data[base + k + 1] * fr : 0, q = (v8 / 255) ** 2.2, p = (y * W + x) * 4;
        img.data[p] = 23 + 150 * q; img.data[p + 1] = 46 + 170 * q; img.data[p + 2] = 49 + 130 * q; img.data[p + 3] = 255;
      }
    }
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; cv.getContext('2d').putImageData(img, 0, 0);
    sp.key = key; sp.image = cv; return cv;
  }
  // Fits a canvas to its size on screen.
  function fit(canvas) {
    const dpr = Math.min(2, devicePixelRatio || 1), w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    const c = canvas.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); return c;
  }
  // Main view: spectrogram, the traces and the selection.
  function drawMain() {
    const canvas = $('main'), c = fit(canvas), w = canvas.clientWidth, h = canvas.clientHeight;
    c.fillStyle = '#172e31'; c.fillRect(0, 0, w, h); c.font = '11px ui-monospace,monospace';
    if (!S.w || !S.view || !S.spec) { c.fillStyle = '#9fb7b1'; c.fillText(S.w ? 'Analysing…' : 'Load a sound.', 12, 22); return; }
    const g = geom(canvas), v = S.view;
    c.imageSmoothingEnabled = true; c.drawImage(specImage(g), PAD.l, PAD.t, g.pw, g.ph);
    // axes: Hz (left), notes (right), seconds (bottom)
    c.fillStyle = '#9fb7b1';
    const span = Math.log10(v.f1 / v.f0), steps = span > 1.2 ? [1, 2, 5] : span > .6 ? [1, 1.5, 2, 3, 5, 7] : [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 7, 8, 9];
    c.textAlign = 'right';
    for (let dec = 1; dec <= 100000; dec *= 10) for (const m of steps) {
      const f = m * dec; if (f < v.f0 || f > v.f1) continue;
      const y = g.y(f); c.strokeStyle = 'rgba(159,183,177,.18)'; c.beginPath(); c.moveTo(PAD.l, y); c.lineTo(PAD.l + g.pw, y); c.stroke();
      c.fillText(f >= 1000 ? +(f / 1000).toFixed(2) + 'k' : String(f), PAD.l - 4, y + 4);
    }
    c.textAlign = 'left';
    const semis = 12 * Math.log2(v.f1 / v.f0), every = semis > 48 ? 12 : semis > 18 ? 2 : 1;
    for (let m = Math.ceil(midiOf(v.f0)); m <= midiOf(v.f1); m++) {
      if (((m % 12) + 12) % 12 % every && every !== 12) continue; if (every === 12 && m % 12) continue;
      const y = g.y(hzOf(m)); c.fillRect(PAD.l + g.pw, y, 4, 1); c.fillText(noteName(hzOf(m)), PAD.l + g.pw + 6, y + 4);
    }
    const tstep = [.001, .002, .005, .01, .02, .05, .1, .2, .5, 1, 2, 5, 10, 20, 30, 60].find(s => (v.t1 - v.t0) / s <= 10) || 120;
    for (let t = Math.ceil(v.t0 / tstep) * tstep; t <= v.t1; t += tstep) { const x = g.x(t); c.fillRect(x, PAD.t + g.ph, 1, 4); c.fillText(+t.toFixed(3) + ' s', x + 2, h - 4); }
    c.save(); c.beginPath(); c.rect(PAD.l, PAD.t, g.pw, g.ph); c.clip();
    if (S.sel) { const a = g.x(tOf(S.sel[0]) - .5 / AR()), b = g.x(tOf(S.sel[1]) + .5 / AR()); c.fillStyle = 'rgba(255,243,107,.12)'; c.fillRect(a, PAD.t, b - a, g.ph); c.strokeStyle = 'rgba(255,243,107,.6)'; c.strokeRect(a, PAD.t, b - a, g.ph); }
    const i0 = Math.max(0, iOf(v.t0) - 1), i1 = Math.min(N() - 1, iOf(v.t1) + 1);
    // Draws one trace.
    const trace = (vals, ink, width, mult = 1, outline = false) => {
      if (!vals) return;
      const path = () => { c.beginPath(); let on = false; for (let i = i0; i <= i1; i++) { const f = vals[i]; if (f > 0) { const X = g.x(tOf(i)), Y = g.y(f * mult); if (on) c.lineTo(X, Y); else c.moveTo(X, Y); on = true; } else on = false; } };
      if (outline) { path(); c.strokeStyle = '#111'; c.lineWidth = width + 2.5; c.stroke(); }
      path(); c.strokeStyle = ink; c.lineWidth = width; c.stroke();
      if (outline && (i1 - i0) < g.pw / 4) for (let i = i0; i <= i1; i++) if (vals[i] > 0) { c.fillStyle = ink; c.fillRect(g.x(tOf(i)) - 1.5, g.y(vals[i]) - 1.5, 3, 3); }
    };
    if ($('showHarm').checked) for (let k = 2; k <= 8; k++) trace(S.edit, 'rgba(255,243,107,.3)', 1, k);
    if ($('showPartial').checked) trace(S.series.partial, INK.partial, 1.3);
    if ($('showYin').checked) trace(S.series.yin, INK.yin, 1.3);
    if ($('showCdp').checked) trace(S.series.cdp, INK.cdp, 1.3);
    if ($('showEdit').checked) trace(S.edit, INK.edit, 2, 1, true);
    // no-pitch / no-sound marks of the edited trace along the bottom
    if (S.edit) for (let i = i0; i <= i1; i++) if (!(S.edit[i] > 0)) { c.fillStyle = S.edit[i] === NOT_SOUND ? '#41504f' : '#c2772e'; const x = g.x(tOf(i) - .5 / AR()); c.fillRect(x, PAD.t + g.ph - 5, Math.max(1, g.x(tOf(i) + .5 / AR()) - x), 5); }
    if (S.cursor !== null) { c.fillStyle = '#fff'; c.fillRect(g.x(S.cursor), PAD.t, 1, g.ph); }
    c.restore();
  }
  // Overview of the whole sound with the visible part marked.
  function drawOver() {
    const canvas = $('over'), c = fit(canvas), w = canvas.clientWidth, h = canvas.clientHeight;
    c.fillStyle = '#172e31'; c.fillRect(0, 0, w, h);
    if (!S.w || !S.view) return;
    const d = S.w.d, X = t => t / d * w, vals = S.edit || S.series.cdp;
    let lo = Infinity, hi = 0; for (const f of vals || []) if (f > 0) { lo = Math.min(lo, f); hi = Math.max(hi, f); }
    if (vals && hi > 0) {
      const Y = f => h - 4 - (Math.log(f / lo) / Math.max(.1, Math.log(hi / lo))) * (h - 8);
      c.strokeStyle = INK.edit; c.lineWidth = 1; c.beginPath(); let on = false;
      for (let i = 0; i < vals.length; i++) { const f = vals[i]; if (f > 0) { if (on) c.lineTo(X(tOf(i)), Y(f)); else c.moveTo(X(tOf(i)), Y(f)); on = true; } else on = false; }
      c.stroke();
    }
    c.fillStyle = 'rgba(255,255,255,.15)'; c.fillRect(X(S.view.t0), 0, X(S.view.t1) - X(S.view.t0), h);
    c.strokeStyle = '#d8ffff'; c.strokeRect(X(S.view.t0) + .5, .5, X(S.view.t1) - X(S.view.t0) - 1, h - 1);
  }

  // ------------------------------------------------------------ editing
  function snapshot() { S.undo.push(Float32Array.from(S.edit)); if (S.undo.length > 200) S.undo.shift(); S.redo = []; }
  function undo() { if (!S.undo.length) return; S.redo.push(S.edit); S.edit = S.undo.pop(); refresh(); }
  function redo() { if (!S.redo.length) return; S.undo.push(S.edit); S.edit = S.redo.pop(); refresh(); }
  const range = () => S.sel ? [S.sel[0], S.sel[1]] : [0, N() - 1];
  const snapHz = f => $('snap').checked ? hzOf(Math.round(midiOf(f))) : f;
  function apply(fn) { if (!S.edit) return; snapshot(); const [a, b] = range(); fn(a, b); refresh(); }
  const scale = r => apply((a, b) => { for (let i = a; i <= b; i++) if (S.edit[i] > 0) S.edit[i] *= r; });
  // Smooth: 5-window median, then a 5-window mean, in the log domain, within each pitched run.
  function smooth() {
    apply((a, b) => {
      const src = Float32Array.from(S.edit), med = Float32Array.from(src), ok = i => i >= a && i <= b && src[i] > 0;
      for (let i = a; i <= b; i++) if (src[i] > 0) { const w = []; for (let j = i - 2; j <= i + 2; j++) if (ok(j)) w.push(Math.log(src[j])); w.sort((p, q) => p - q); med[i] = Math.exp(w[w.length >> 1]); }
      for (let i = a; i <= b; i++) if (src[i] > 0) { let s = 0, n = 0; for (let j = i - 2; j <= i + 2; j++) if (j >= a && j <= b && med[j] > 0 && src[j] > 0) { s += Math.log(med[j]); n++; } S.edit[i] = Math.exp(s / n); }
    });
  }
  // Straight glide between the first and last pitched windows of the selection (logarithmic: a straight line in pitch).
  function straight() {
    if (!S.sel) { status('Select a range first.'); return; }
    apply((a, b) => {
      let p = a, q = b; while (p <= b && !(S.edit[p] > 0)) p++; while (q >= a && !(S.edit[q] > 0)) q--;
      if (q <= p) return;
      const A = Math.log(S.edit[p]), B = Math.log(S.edit[q]);
      for (let i = a; i <= b; i++) S.edit[i] = Math.exp(A + (B - A) * clamp((i - p) / (q - p), 0, 1));
    });
  }
  // Fill no-pitch windows (−1) between pitched windows by logarithmic interpolation. No-sound windows (−2) are kept.
  function fillGaps(v, a, b) {
    for (let i = a; i <= b; i++) {
      if (v[i] !== NOT_PITCH) continue;
      let p = i - 1, q = i; while (q <= b && v[q] === NOT_PITCH) q++;
      const L = p >= a && v[p] > 0 ? v[p] : null, R = q <= b && v[q] > 0 ? v[q] : null;
      for (let j = i; j < q; j++) v[j] = L && R ? Math.exp(Math.log(L) + (Math.log(R) - Math.log(L)) * (j - p) / (q - p)) : (L || R || NOT_PITCH);
      i = q - 1;
    }
  }
  // Copies the selected method's values into the edited trace.
  function take() {
    const src = S.series[$('from').value]; if (!src) return;
    apply((a, b) => { for (let i = a; i <= b; i++) S.edit[i] = src[i]; });
  }

  // pointer editing on the main view
  let drag = null;
  function at(e) { const canvas = $('main'), b = canvas.getBoundingClientRect(), g = geom(canvas), x = e.clientX - b.left, y = e.clientY - b.top; return {g, x, y, t: g.t(x), f: g.f(y), i: iOf(g.t(x))}; }
  // Pointer down: starts a selection, a move of the selected values or a drawing.
  function down(e) {
    if (!S.edit || !S.view || e.button !== 0) return;
    const p = at(e); $('main').setPointerCapture(e.pointerId); e.preventDefault();
    if (S.tool === 'select') {
      if (S.sel && p.i >= S.sel[0] && p.i <= S.sel[1] && S.edit[p.i] > 0 && Math.abs(p.g.y(S.edit[p.i]) - p.y) < 14) {
        snapshot(); drag = {kind: 'move', f: p.f, base: Float32Array.from(S.edit)};
      } else drag = {kind: 'select', i: p.i, x: p.x, moved: false};
    } else if (S.tool === 'draw') { snapshot(); drag = {kind: 'draw', i: p.i, f: snapHz(p.f)}; S.edit[p.i] = drag.f; refresh(); }
    else { snapshot(); drag = {kind: 'erase', i: p.i}; S.edit[p.i] = NOT_PITCH; refresh(); }
  }
  // Continues the selection, the move or the drawing.
  function move(e) {
    const p = S.view && at(e);
    if (p) hover(p);
    if (!drag || !p) return;
    if (drag.kind === 'select') {
      if (Math.abs(p.x - drag.x) > 3) drag.moved = true;
      if (drag.moved) S.sel = [Math.min(drag.i, p.i), Math.max(drag.i, p.i)];
    } else if (drag.kind === 'move') {
      let cents = 1200 * Math.log2(p.f / drag.f); if ($('snap').checked) cents = Math.round(cents / 100) * 100;
      const r = 2 ** (cents / 1200);
      for (let i = S.sel[0]; i <= S.sel[1]; i++) if (drag.base[i] > 0) S.edit[i] = drag.base[i] * r;
      $('selInfo').textContent = 'moved ' + (cents >= 0 ? '+' : '−') + Math.abs(cents).toFixed(0) + ' cents';
    } else if (drag.kind === 'draw') {
      const f = snapHz(p.f), a = drag.i, b = p.i;
      for (let i = Math.min(a, b); i <= Math.max(a, b); i++) S.edit[i] = a === b ? f : Math.exp(Math.log(drag.f) + (Math.log(f) - Math.log(drag.f)) * (i - a) / (b - a));
      drag.i = b; drag.f = f;
    } else if (drag.kind === 'erase') { for (let i = Math.min(drag.i, p.i); i <= Math.max(drag.i, p.i); i++) S.edit[i] = NOT_PITCH; drag.i = p.i; }
    refresh();
  }
  // Ends the gesture; a click without movement clears the selection.
  function up() {
    if (drag?.kind === 'select' && !drag.moved) S.sel = null;
    drag = null; refresh();
  }
  // Shows time, frequency and the value of every trace.
  function hover(p) {
    if (p.x < PAD.l || p.x > PAD.l + p.g.pw) return;
    const parts = [p.t.toFixed(3) + ' s', 'cursor ' + hzText(p.f)];
    if (S.edit) for (const k of ['edit', 'cdp', 'yin', 'partial']) { const v = k === 'edit' ? S.edit : S.series[k]; if (v) parts.push(LABEL[k] + ' ' + hzText(v[p.i])); }
    $('hover').textContent = parts.join(' · ');
  }

  // ------------------------------------------------------------ comparison table
  function compare() {
    const t = $('compare'); if (!S.edit) { t.replaceChildren(); return; }
    const [a, b] = range(), cdp = S.series.cdp;
    const rows = ['cdp', 'yin', 'partial', 'edit'].map(k => {
      const v = k === 'edit' ? S.edit : S.series[k]; if (!v) return null;
      const p = []; let agree = 0, both = 0, jumps = 0, last = 0;
      for (let i = a; i <= b; i++) {
        if (v[i] > 0) { p.push(v[i]); if (last > 0 && Math.abs(12 * Math.log2(v[i] / last)) > 9) jumps++; last = v[i]; }
        if (v[i] > 0 && cdp[i] > 0) { both++; if (Math.abs(1200 * Math.log2(v[i] / cdp[i])) <= 50) agree++; }
      }
      p.sort((x, y) => x - y);
      const med = p.length ? p[p.length >> 1] : 0;
      return [LABEL[k], (100 * p.length / (b - a + 1)).toFixed(0) + ' %', med ? hzText(med) : '—', k === 'cdp' ? '—' : both ? (100 * agree / both).toFixed(0) + ' %' : '—', String(jumps)];
    }).filter(Boolean);
    t.replaceChildren(el('caption', {style: 'text-align:left', text: S.sel ? 'Selection (windows ' + a + '–' + b + ')' : 'Whole sound'}),
      el('tr', {}, ...['Trace', 'Pitched windows', 'Median', 'Within 50 cents of CDP', 'Jumps over 9 semitones'].map(h => el('th', {text: h}))),
      ...rows.map(r => el('tr', {}, ...r.map(x => el('td', {text: x})))));
  }

  // ------------------------------------------------------------ export
  function riffChunks(bytes) {
    const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), out = [];
    for (let at = 12; at + 8 <= bytes.length;) {
      const n = v.getUint32(at + 4, true), id = String.fromCharCode(...bytes.subarray(at, at + 4));
      out.push({id, bytes: bytes.subarray(at, Math.min(bytes.length, at + 8 + n + n % 2))}); at += 8 + n + n % 2;
    }
    return out;
  }
  // The values to export; gaps are filled when that option is on.
  function exportValues() {
    const v = Float32Array.from(S.edit);
    if ($('gaps').value === 'interp') fillGaps(v, 0, v.length - 1);
    return v;
  }
  // Builds a CDP pitch file: the header of CDP's own file with the edited values as data.
  function frqBytes(values) {
    const fmt = S.cdp.fmt.bytes, list = S.cdp.list.bytes, dataLen = values.length * 4;
    const out = new Uint8Array(12 + fmt.length + list.length + 8 + dataLen), dv = new DataView(out.buffer);
    out.set([82, 73, 70, 70]); dv.setUint32(4, out.length - 8, true); out.set([87, 65, 86, 69], 8);
    let at = 12; out.set(fmt, at); at += fmt.length; out.set(list, at); at += list.length;
    out.set([100, 97, 116, 97], at); dv.setUint32(at + 4, dataLen, true); at += 8;
    for (let i = 0; i < values.length; i++) dv.setFloat32(at + i * 4, values[i], true);
    return out;
  }
  const safeStem = () => (S.name.replace(/\.[^.]+$/, '').replace(/[^\w.-]+/g, '_') || 'sound');
  const quote = n => /^[\w.-]+$/.test(n) ? n : "'" + n.replace(/'/g, "'\\''") + "'";
  // The CDP commands behind the page, as a shell script.
  function script() {
    const stem = safeStem();
    return ['#!/bin/sh', '# RTX REPITCH GETPITCH · CDP commands for the CDP trace and the analysis grid of ' + stem + '-rtx.frq.',
      ...S.cdp.cmds,
      '# ' + stem + '-rtx.frq: the header of ' + stem + '-cdp.frq with the edited trace as data (' + N() + ' windows, ' + AR().toFixed(5) + ' windows/s).',
      '# YIN, the lowest strong partial and the editing are not CDP processes. Use the pitch file with an analysis made by the pvoc anal line above.', ''].join('\n');
  }
  // The trace as breakpoint text, pitched windows only.
  function brkText(values) {
    const lines = [];
    for (let i = 0; i < values.length; i++) if (values[i] > 0) lines.push((i / AR()).toFixed(6) + ' ' + values[i].toFixed(4));
    return lines.join('\n') + '\n';
  }

  // ------------------------------------------------------------ listening (own mixer; the .frq layer runs CDP)
  let playing = null, heard = {bytes: null, wav: null};
  // Stops playback.
  function stopPlay() {
    if (playing) { playing.ac.close(); cancelAnimationFrame(playing.frame); playing = null; }
    S.cursor = null; $('play').textContent = 'Play'; if (S.view) drawMain();
  }
  // Plays the original and the edited pitch together.
  async function play() {
    if (playing) return stopPlay();
    if (!S.bytes || !S.edit) return;
    const wantO = $('origOn').checked, wantP = $('pitchOn').checked, src = $('pitchSrc').value;
    if (!wantO && !wantP) { status('Switch on the original, the pitch or both.'); return; }
    const start = S.sel ? Math.max(0, tOf(S.sel[0])) : S.view.t0, end = S.sel ? Math.min(S.w.d, tOf(S.sel[1])) : S.view.t1;
    $('play').disabled = true;
    try {
      const ac = new AudioContext(), t0 = ac.currentTime + .1, gains = {}, nodes = [];
      const gain = (key, slider) => { const g = ac.createGain(); g.gain.value = +slider.value; g.connect(ac.destination); gains[key] = g; return g; };
      const buffer = async bytes => ac.decodeAudioData(bytes.slice().buffer);
      if (wantO) { const n = ac.createBufferSource(); n.buffer = await buffer(S.bytes); n.connect(gain('orig', $('origVol'))); n.start(t0, start, end - start); nodes.push(n); }
      if (wantP && src === 'frq') {
        const bytes = frqBytes(exportValues());
        if (!heard.wav || !sameBytes(heard.bytes, bytes)) {
          status('CDP: pitchinfo hear and pvoc synth on the exported pitch file…');
          const ana = (await CDP.batch(['pitchinfo'], [['hear', '/in.frq', '/out.wav']], {'/in.frq': bytes}).done)[0].bytes;
          heard = {bytes, wav: (await CDP.batch(['pvoc'], [['synth', '/in.wav', '/out.wav']], {'/in.wav': ana}).done)[0].bytes};
          status('CDP accepted the pitch file: pitchinfo hear ' + safeStem() + '-rtx.frq tone.ana · pvoc synth tone.ana tone.wav');
        }
        const n = ac.createBufferSource(); n.buffer = await buffer(heard.wav); n.connect(gain('pitch', $('pitchVol')));
        n.start(t0, clamp(start, 0, n.buffer.duration), end - start); nodes.push(n);
      } else if (wantP) {
        const vals = src === 'edit' ? S.edit : S.series[src], o = ac.createOscillator(), env = ac.createGain();
        o.type = 'sine'; env.gain.value = 0;
        for (let i = iOf(start); i <= iOf(end); i++) {
          const t = t0 + Math.max(0, tOf(i) - start);
          if (vals[i] > 0) { o.frequency.setValueAtTime(vals[i], t); env.gain.setTargetAtTime(.5, t, .004); } else env.gain.setTargetAtTime(0, t, .004);
        }
        o.connect(env).connect(gain('pitch', $('pitchVol'))); o.start(t0); o.stop(t0 + end - start + .05); nodes.push(o);
      }
      playing = {ac, gains, frame: 0};
      const tick = () => { if (playing?.ac !== ac) return; const t = start + ac.currentTime - t0; if (t > end) return stopPlay(); S.cursor = Math.max(start, t); drawMain(); playing.frame = requestAnimationFrame(tick); };
      tick(); $('play').textContent = 'Stop';
    } catch (e) { status('Listening failed: ' + e.message); stopPlay(); }
    finally { $('play').disabled = false; }
  }
  const sameBytes = (a, b) => a && b && a.length === b.length && a.every((x, i) => x === b[i]);

  // ------------------------------------------------------------ refresh and wiring
  function refresh() {
    drawMain(); drawOver(); compare();
    const ready = !!(S.edit && S.cdp);
    for (const id of ['saveFrq', 'saveTxt', 'saveScript', 'play']) $(id).disabled = !ready;
    $('undo').disabled = !S.undo.length; $('redo').disabled = !S.redo.length;
    if (!drag || drag.kind !== 'move') $('selInfo').textContent = S.sel ? 'selection ' + tOf(S.sel[0]).toFixed(3) + '–' + tOf(S.sel[1]).toFixed(3) + ' s (' + (S.sel[1] - S.sel[0] + 1) + ' windows)' : 'no selection: the buttons act on the whole trace';
    if (ready) {
      $('frqInfo').textContent = safeStem() + '-rtx.frq · ' + N() + ' windows · ' + AR().toFixed(5) + ' windows/s · header from repitch getpitch on pvoc anal 1 -c' + $('points').value + ' -o' + $('overlap').value + '.';
      $('script').hidden = false; $('script').textContent = script();
    }
  }
  $('file').onchange = async () => { const f = $('file').files[0]; $('file').value = ''; if (f) load(new Uint8Array(await f.arrayBuffer()), f.name); };
  $('test').onchange = async () => { const n = $('test').value; $('test').value = ''; if (n) load(new Uint8Array(await (await fetch('test-sounds/' + n)).arrayBuffer()), n); };
  $('analyse').onclick = analyse;
  for (const id of ['showCdp', 'showYin', 'showPartial', 'showEdit', 'showHarm']) $(id).onchange = refresh;
  const main = $('main');
  main.onpointerdown = down; main.onpointermove = move; main.onpointerup = up; main.onlostpointercapture = () => { if (drag) up(); };
  main.addEventListener('wheel', e => {
    if (!S.view) return; e.preventDefault();
    const p = at(e);
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) pan(e.deltaX / main.clientWidth * (S.view.t1 - S.view.t0));
    else if (e.shiftKey) zoomPitch(e.deltaY > 0 ? 1.15 : 1 / 1.15, p.f);
    else zoomTime(e.deltaY > 0 ? 1.25 : 1 / 1.25, p.t);
  }, {passive: false});
  // Keyboard: undo, redo and clear selection.
  main.onkeydown = e => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
    else if (e.key === 'Escape') { S.sel = null; refresh(); }
  };
  const over = $('over');
  const overMove = e => { if (!S.view) return; const b = over.getBoundingClientRect(), t = (e.clientX - b.left) / b.width * S.w.d, span = S.view.t1 - S.view.t0; pan(t - span / 2 - S.view.t0); };
  over.onpointerdown = e => { over.setPointerCapture(e.pointerId); overMove(e); };
  over.onpointermove = e => { if (over.hasPointerCapture(e.pointerId)) overMove(e); };
  $('zin').onclick = () => S.view && zoomTime(1 / 1.6); $('zout').onclick = () => S.view && zoomTime(1.6);
  $('pin').onclick = () => S.view && zoomPitch(1 / 1.4); $('pout').onclick = () => S.view && zoomPitch(1.4);
  $('zfit').onclick = () => { if (S.w && S.cdp) { fitView(); refresh(); } };
  $('zsel').onclick = () => { if (!S.sel || !S.view) return; const a = tOf(S.sel[0]), b = tOf(S.sel[1]), m = Math.max(.01, (b - a) * .1); S.view.t0 = Math.max(0, a - m); S.view.t1 = Math.min(S.w.d, b + m); refresh(); };
  $('offset').onchange = () => { S.offset = clamp(+$('offset').value || 0, -50, 50) / 1000; resample(); refresh(); };
  $('autoOffset').onclick = () => { if (S.cdp) { autoOffset(); refresh(); } };
  // Selects the editing tool.
  for (const b of $('tool').querySelectorAll('button[data-tool]')) b.onclick = () => {
    S.tool = b.dataset.tool; for (const x of $('tool').querySelectorAll('button[data-tool]')) x.setAttribute('aria-pressed', String(x === b));
    main.classList.toggle('draw', S.tool !== 'select');
  };
  $('undo').onclick = undo; $('redo').onclick = redo;
  $('octUp').onclick = () => scale(2); $('octDown').onclick = () => scale(.5);
  $('stUp').onclick = () => scale(2 ** (1 / 12)); $('stDown').onclick = () => scale(2 ** (-1 / 12));
  $('smooth').onclick = smooth; $('lineSel').onclick = straight;
  $('fill').onclick = () => apply((a, b) => fillGaps(S.edit, a, b));
  $('clear').onclick = () => apply((a, b) => { for (let i = a; i <= b; i++) S.edit[i] = NOT_PITCH; });
  $('take').onclick = take;
  $('play').onclick = play;
  for (const [id, key] of [['origVol', 'orig'], ['pitchVol', 'pitch']]) $(id).oninput = () => { const g = playing?.gains[key]; if (g) g.gain.value = +$(id).value; };
  $('saveFrq').onclick = () => download(safeStem() + '-rtx.frq', frqBytes(exportValues()), 'application/octet-stream');
  $('saveTxt').onclick = () => download(safeStem() + '-rtx.txt', brkText(exportValues()), 'text/plain');
  $('saveScript').onclick = () => download(safeStem() + '-rtx-getpitch.sh', script(), 'text/x-sh');
  new ResizeObserver(() => { if (S.spec) S.spec.key = ''; drawMain(); drawOver(); }).observe(main);
  refresh();
  // For tests and the browser console.
  window.RTXGetpitch = {S, frqBytes, exportValues, analyse, take, smooth, scale, fillGaps, brkText};
})();
