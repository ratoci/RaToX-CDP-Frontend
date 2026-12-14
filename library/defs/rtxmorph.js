// RTX MORPH: MORPH MORPH (morph morph 1-2) with a two-spectra morph map. Every render is the plain CDP command;
// the page adds a workflow around it: two WAVs analysed with PVOC ANAL, the map, a frame-exact prediction of the
// result, listening through PVOC SYNTH, and the whole chain as a script.
// Process-specific interface module: morphMap (below). Rules from CDP8 dev/morph/morph.c (specmorph, do_specmorph,
// warped_cosin, time_warp, cosin_lookup), ap_morph.c (check_consistency_of_morph_params, cosine table) and
// cdp2k/tklib1.c (MORPH ranges and defaults).
(() => {
  const S = SPECTRAL;
  const {el, clamp, fmt, seconds, download} = CDP.util;
  const frameTime = a => a ? a.hop / a.rate : 16 / 44100;
  const lastStart = (d, r, c, a) => a ? (a.frames - 1) * frameTime(a) : 1000;
  const time = (id, desc, native, range, rangeText) =>
    S.number(id, desc, range, 0, 's', {native, rangeText, step: 'any'});
  const second = () => CDP.page?.module('labelledSources')?.list()[1] || null;

  // ------------------------------------------------------------ morph rules (CDP's own arithmetic)
  const COS = Array.from({length: 513}, (_, n) => n === 512 ? 1 : clamp(1 - (Math.cos(n * Math.PI / 512) + 1) / 2, 0, 1));
  const timeWarp = (r, e) => Math.pow(Math.min(r * 2, 1), e) / 2;
  function warpedCos(r, e) {
    if (r < .5) r = timeWarp(r, e); else if (r > .5) r = 1 - timeWarp(1 - r, e);
    const di = r * 512, i = Math.floor(di);
    return COS[i] + (COS[Math.min(i + 1, 512)] - COS[i]) * (di - i);
  }
  const shape = (mode, r, e) => mode === 1 ? Math.pow(r, e) : warpedCos(r, e);
  // Window numbers as CDP rounds them (setup_internal_morph_params).
  function plan(s, mode, a, b) {
    const ft = frameTime(a), w = x => Math.round(x / ft);
    const p = {ft, mode, st: w(s.stagger), aS: w(s.as), aE: w(s.ae), fS: w(s.fs), fE: w(s.fe), ea: s.expa, ef: s.expf};
    p.sM = Math.min(p.aS, p.fS); p.eM = Math.max(p.aE, p.fE);
    p.frames = b ? p.st + b.frames : a.frames;   // CDP's loop ends when sound 2 ends (see RTXMORPH-001 for its tail)
    return p;
  }
  // Interpolation ratios at output window w: 0 = sound 1, 1 = sound 2 (do_specmorph: strict > start, < end).
  function ratios(p, w) {
    const one = (S0, E, e) => w <= S0 ? 0 : w >= E ? 1 : shape(p.mode, (w - S0) / (E - S0), e);
    if (w - p.st < 0 || w < p.sM) return {amp: 0, frq: 0, from: 'sound 1'};
    if (w >= p.eM) return {amp: 1, frq: 1, from: 'sound 2'};
    return {amp: one(p.aS, p.aE, p.ea), frq: one(p.fS, p.fE, p.ef), from: 'morph'};
  }
  function reader(a) {
    const v = new DataView(a.bytes.buffer, a.bytes.byteOffset, a.bytes.byteLength);
    let at = 12;
    while (at + 8 <= a.bytes.length && v.getUint32(at, false) !== 0x64617461) { const n = v.getUint32(at + 4, true); at += 8 + n + (n % 2); }
    const base = at + 8, bins = a.bins;
    return {frames: a.frames, bins, amp: (f, c) => v.getFloat32(base + (f * bins + c) * 8, true), frq: (f, c) => v.getFloat32(base + (f * bins + c) * 8 + 4, true)};
  }
  // One output window as CDP computes it: [amp, frq] pairs (float32, as CDP stores them).
  function predictFrame(p, A, B, w) {
    const out = new Float32Array(A.bins * 2), j = w - p.st;
    const take = (R, f) => { for (let c = 0; c < A.bins; c++) { out[2 * c] = R.amp(f, c); out[2 * c + 1] = R.frq(f, c); } };
    if (j < 0 || w < p.sM) { take(A, Math.min(w, A.frames - 1)); return out; }
    if (w >= p.eM) { take(B, j); return out; }
    take(A, Math.min(w, A.frames - 1));
    const part = (S0, E, e, k, get) => {
      if (w <= S0) return;
      const r = w < E ? shape(p.mode, (w - S0) / (E - S0), e) : 1;
      for (let c = 0; c < A.bins; c++) { const x = out[2 * c + k]; out[2 * c + k] = r === 1 && w >= E ? get(j, c) : Math.fround(x + (get(j, c) - x) * r); }
    };
    part(p.aS, p.aE, p.ea, 0, B.amp); part(p.fS, p.fE, p.ef, 1, B.frq);
    return out;
  }

  // ------------------------------------------------------------ original sample type (RTXMORPH-003)
  // CDP refuses two analysis files whose sources had different sample types (readfiles.c: “Incompatible
  // original-sample-type”). It reads the type from the 'original sampsize' property of a .ana file, and for a .pvx
  // from wSourceFormat (float) or else the source's bits per sample (sfsys.c pvx_createprops). The field only names
  // the sample type the analysis came from; the spectral data does not depend on it.
  function fmtAt(bytes) {
    const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    for (let at = 12; at + 8 <= bytes.length;) {
      const n = v.getUint32(at + 4, true); if (v.getUint32(at, false) === 0x666d7420) return at + 8; at += 8 + n + (n % 2);
    }
    return -1;
  }
  const sampsizeAt = bytes => { const i = new TextDecoder('latin1').decode(bytes).indexOf('original sampsize\n'); return i < 0 ? -1 : i + 18; };
  const TYPE_NAMES = {0: '8-bit', 1: '16-bit', 2: '32-bit float', 3: '32-bit integer', 4: '24-bit', 5: '24-bit (in 32)', 6: '20-bit (in 24)'};   // sampletype in sfsys.h
  function sampleType(a) {
    const v = new DataView(a.bytes.buffer, a.bytes.byteOffset, a.bytes.byteLength);
    if (a.ext === 'pvx') { const f = fmtAt(a.bytes); if (f < 0) return null; return v.getUint16(f + 52, true) === 3 ? 'float' : v.getUint16(f + 14, true) + '-bit'; }
    const at = sampsizeAt(a.bytes); return at < 0 ? null : new TextDecoder('latin1').decode(a.bytes.subarray(at, at + 8));
  }
  const typeName = (a, t) => a.ext === 'pvx' ? (t === 'float' ? '32-bit float' : t + ' integer') : (TYPE_NAMES[new DataView(Uint8Array.from(t.match(/../g), h => parseInt(h, 16)).buffer).getUint32(0, true)] || 'type ' + t);
  // A copy of b whose header records a's original sample type. Only those header bytes change.
  function withTypeOf(a, b) {
    const out = b.bytes.slice();
    if (b.ext === 'pvx') {
      const fa = fmtAt(a.bytes), fb = fmtAt(out);
      for (const [from, to] of [[8, 16], [18, 20], [52, 54]]) out.set(a.bytes.subarray(fa + from, fa + to), fb + from);
    } else out.set(a.bytes.subarray(sampsizeAt(a.bytes), sampsizeAt(a.bytes) + 8), sampsizeAt(out));
    return out;
  }

  // ------------------------------------------------------------ MODULE: Morph map (process-specific, RTX MORPH)
  // Rows on one output-time axis: sound 1, sound 2 (placed at the stagger), amplitude and frequency lanes (interpolation
  // ratio 0–1), and the result (predicted, or CDP's render once there is one). A cursor links the rows to a spectrum
  // slice of sound 1, sound 2 and the result at that moment. Drag: sound 2 strip = stagger; lane end handles = as/ae,
  // fs/fe; lane middle handle = expa/expf. Opts: none.
  CDP.modules.morphMap = (ctx) => {
    let map, slice, info, link, follow, auto, updateBtn, typeNote, view, audio, listenMsg, rendered = null, cursor = 0, drag = null, preview = null, refresh = false;
    const wavs = {one: null, two: null};   // original sounds when the page analysed them (Start from two sounds)
    const cache = new Map();   // strip images
    const L = 112, R = 10, rows = [['one', 64], ['two', 64], ['amp', 52], ['frq', 52], ['res', 64]], AXIS = 22;
    const top = {}; { let y = 4; for (const [k, h] of rows) { top[k] = [y, h]; y += h + 6; } top.axis = y; }
    const H = top.axis + AXIS;
    const s = ctx.state;
    const A = () => ctx.source && ctx.source.frames ? ctx.source : null, B = () => second();
    let frozen = null;   // the time span is held while a handle is dragged, so the strips need not be redrawn
    const span = () => frozen ?? (() => { const a = A(), b = B(); return Math.max(a ? a.d : 1, b ? s.stagger + b.d : 0, rendered ? rendered.d : 0); })();
    const W = () => map.clientWidth;
    const xOf = t => L + t / span() * (W() - L - R), tOf = x => clamp((x - L) / (W() - L - R), 0, 1) * span();
    const P = () => A() && B() && !check(s, ctx) ? plan(s, ctx.mode, A(), B()) : null;   // no prediction for settings CDP refuses
    const overlap = () => { const a = A(), b = B(); return [s.stagger, Math.min(a.d, s.stagger + b.d) - 2 * frameTime(a)]; };
    function set(values) {
      for (const [k, v] of Object.entries(values)) s[k] = Number(v.toFixed(k.startsWith('exp') ? 3 : 4));
      ctx.sync(); ctx.markChanged(); ctx.update();
    }
    // Amplitude to colour, dB against the loudest frame of the two sounds.
    let peak = 1;
    function measurePeak() {
      peak = 1e-9;
      for (const a of [A(), B()]) if (a) { const r = reader(a), stride = Math.max(1, Math.floor(a.frames / 300)); for (let f = 0; f < a.frames; f += stride) for (let c = 0; c < a.bins; c++) peak = Math.max(peak, r.amp(f, c)); }
    }
    const level = amp => clamp((20 * Math.log10(Math.max(amp, 1e-12) / peak) + 72) / 72, 0, 1);
    // A strip: frames chosen by frameAt(column) (null = empty), channels on a log scale of channel number.
    function strip(key, width, height, bins, frameAt) {
      const id = key + ':' + width + ':' + height;
      if (cache.has(id)) return cache.get(id);
      const c = document.createElement('canvas'); c.width = width; c.height = height;
      const g = c.getContext('2d'), im = g.createImageData(width, height), top = Math.log(bins - .5);
      const rowOf = ch => height - 1 - Math.floor(Math.log(ch) / top * (height - 1));
      for (let x = 0; x < width; x++) {
        const fr = frameAt(x); if (!fr) continue;
        for (let ch = 1; ch < bins; ch++) {
          const v = level(fr[2 * ch]), y0 = rowOf(ch + .5), y1 = rowOf(Math.max(ch - .5, 1));
          for (let y = Math.max(0, y0); y <= Math.min(height - 1, y1); y++) {
            const i = (y * width + x) * 4; im.data[i] = 255 * Math.pow(v, .7); im.data[i + 1] = 190 * Math.pow(v, 1.6); im.data[i + 2] = 90 * v + 40 * (1 - v); im.data[i + 3] = 255;
          }
        }
      }
      g.putImageData(im, 0, 0); cache.set(id, c); return c;
    }
    function frameOf(a, f) { const r = reader(a), out = new Float32Array(a.bins * 2); for (let c = 0; c < a.bins; c++) { out[2 * c] = r.amp(f, c); out[2 * c + 1] = r.frq(f, c); } return out; }
    function draw() {
      if (!map) return;
      const w = W(); map.width = w * devicePixelRatio; map.height = H * devicePixelRatio;
      const g = map.getContext('2d'); g.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0); g.clearRect(0, 0, w, H);
      g.font = '12px system-ui, sans-serif'; g.textBaseline = 'middle';
      const a = A(), b = B(), p = P(), iw = Math.max(1, Math.round(w - L - R));
      const label = (k, text, sub) => { const [y, h] = top[k]; g.fillStyle = '#333'; g.fillText(text, 6, y + h / 2 - (sub ? 7 : 0)); if (sub) { g.fillStyle = '#777'; g.fillText(sub, 6, y + h / 2 + 8); } };
      const frame = (k) => { const [y, h] = top[k]; g.strokeStyle = '#ccc'; g.strokeRect(L + .5, y + .5, iw - 1, h - 1); };
      label('one', 'Sound 1', 'infile'); label('two', 'Sound 2', 'infile2'); label('amp', 'Amplitude', 'as → ae · expa'); label('frq', 'Frequency', 'fs → fe · expf');
      label('res', rendered ? 'Result' : 'Result', rendered ? 'CDP render' : p ? 'predicted' : '');
      for (const [k] of rows) frame(k);
      if (!a) { g.fillStyle = '#777'; g.fillText('Load two analysis files, or start from two sounds.', L + 10, top.one[0] + 30); return; }
      const T = span(), colT = x => x / iw * T, frameAt = (an, t0) => x => { const f = Math.floor((colT(x) - t0) / frameTime(an)); return f >= 0 && f < an.frames ? frameOf(an, f) : null; };
      g.drawImage(strip('one:' + a.name + a.frames + ':' + T, iw, top.one[1] - 2, a.bins, frameAt(a, 0)), L + 1, top.one[0] + 1);
      if (b) {   // sound 2 is drawn once at its own length and placed at the stagger
        const bw = Math.max(1, Math.round(iw * b.d / T)), [y2, h2] = top.two;
        const img = strip('two:' + b.name + b.frames + ':' + bw, bw, h2 - 2, b.bins, x => { const f = Math.floor(x / bw * b.frames); return f < b.frames ? frameOf(b, f) : null; });
        g.save(); g.beginPath(); g.rect(L + 1, y2 + 1, iw - 2, h2 - 2); g.clip(); g.drawImage(img, xOf(s.stagger) + 1, y2 + 1); g.restore();
      }
      if (b) {
        // Zones where CDP refuses a start (before sound 2 enters) or an end (after either sound ends).
        const [o0, o1] = [s.stagger, Math.min(a.d, s.stagger + b.d)];
        for (const k of ['amp', 'frq']) {
          const [y, h] = top[k]; g.fillStyle = 'rgba(180,60,40,.08)';
          g.fillRect(L, y, xOf(o0) - L, h); g.fillRect(xOf(o1), y, w - R - xOf(o1), h);
          const [S0, E, e] = k === 'amp' ? [s.as, s.ae, s.expa] : [s.fs, s.fe, s.expf];
          g.strokeStyle = k === 'amp' ? '#c0632d' : '#2d6fc0'; g.lineWidth = 2; g.beginPath();
          for (let x = L; x <= w - R; x++) {
            const t = tOf(x), r = t <= S0 ? 0 : t >= E ? 1 : shape(ctx.mode, (t - S0) / (E - S0), e);
            const yy = y + h - 4 - r * (h - 8); x === L ? g.moveTo(x, yy) : g.lineTo(x, yy);
          }
          g.stroke(); g.lineWidth = 1;
          const hy = r => y + h - 4 - r * (h - 8), mid = S0 + (E - S0) / 4;
          for (const [t, r, sq] of [[S0, 0, false], [E, 1, false], [mid, shape(ctx.mode, .25, e), true]]) {
            g.fillStyle = '#fff'; g.beginPath(); sq ? g.rect(xOf(t) - 5, hy(r) - 5, 10, 10) : g.arc(xOf(t), hy(r), 6, 0, 7); g.fill(); g.stroke();
          }
        }
      }
      if (!p && updateBtn) updateBtn.disabled = true;
      if (p) {
        const pa = rendered ? null : reader(a), pb = rendered ? null : reader(b);
        // The prediction is recomputed when a drag ends (or with Update preview), not while a handle moves.
        const want = [a.name, b.name, a.frames, b.frames, T, iw, ctx.mode, s.as, s.ae, s.fs, s.fe, s.expa, s.expf, s.stagger].join(',');
        if (!rendered && (refresh || (!drag && auto.checked)) && preview?.key !== want) {
          preview = {key: want, img: strip('res:' + want, iw, top.res[1] - 2, a.bins,
            x => { const f = Math.floor(colT(x) / p.ft); return f < p.frames ? predictFrame(p, pa, pb, f) : null; })};
          cache.delete('res:' + want);
        }
        refresh = false;
        const res = rendered ? strip('res:r' + rendered.frames + ':' + T, iw, top.res[1] - 2, rendered.bins, frameAt(rendered, 0)) : preview?.img;
        if (res) g.drawImage(res, L + 1, top.res[0] + 1);
        const stale = !rendered && preview?.key !== want;
        if (stale) {
          const [y, h] = top.res; g.fillStyle = 'rgba(245,242,235,.75)'; g.fillRect(L + 1, y + 1, iw - 2, h - 2);
          g.fillStyle = '#555'; g.fillText(drag ? 'Preview updates when you release the handle' : 'Preview out of date · press Update preview', L + 12, y + h / 2);
        }
        updateBtn.disabled = !stale;
        if (rendered && rendered.frames > p.frames) {   // RTXMORPH-001: frames CDP adds after the end of sound 2
          const [y, h] = top.res; g.fillStyle = 'rgba(180,60,40,.35)'; g.fillRect(xOf(p.frames * p.ft), y, xOf(rendered.d) - xOf(p.frames * p.ft), h);
        }
      }
      // Time axis and cursor.
      const [ay] = [top.axis]; g.fillStyle = '#555'; g.strokeStyle = '#999';
      const step = [.05, .1, .2, .25, .5, 1, 2, 5, 10, 30].find(v => T / v < 12) || 60;
      for (let t = 0; t <= T + 1e-9; t += step) { g.beginPath(); g.moveTo(xOf(t), ay); g.lineTo(xOf(t), ay + 4); g.stroke(); g.fillText(fmt(t, 3), xOf(t) - 8, ay + 13); }
      g.strokeStyle = '#b96341'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(xOf(cursor), 2); g.lineTo(xOf(cursor), ay); g.stroke(); g.lineWidth = 1;
      drawSlice();
    }
    // Spectrum slice at the cursor: actual frequency (log Hz) against level, for sound 1, sound 2 and the result.
    function drawSlice() {
      const w = slice.clientWidth, h = 170; slice.width = w * devicePixelRatio; slice.height = h * devicePixelRatio;
      const g = slice.getContext('2d'); g.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0); g.clearRect(0, 0, w, h);
      const a = A(), b = B(), p = P(); if (!a) { info.textContent = ''; return; }
      const nyq = a.rate / 2, X = hz => 40 + Math.log(Math.max(hz, 20) / 20) / Math.log(nyq / 20) * (w - 50), Y = amp => h - 18 - level(amp) * (h - 30);
      g.font = '11px system-ui, sans-serif'; g.fillStyle = '#777'; g.strokeStyle = '#ddd';
      for (const hz of [50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000].filter(f => f < nyq)) { g.beginPath(); g.moveTo(X(hz), 6); g.lineTo(X(hz), h - 16); g.stroke(); g.fillText(hz >= 1000 ? hz / 1000 + 'k' : String(hz), X(hz) - 8, h - 4); }
      const w0 = Math.floor(cursor / frameTime(a)), lines = [];
      if (w0 < a.frames) lines.push(['Sound 1', '#999', frameOf(a, w0)]);
      const j = b ? w0 - Math.round(s.stagger / frameTime(a)) : -1;
      if (b && j >= 0 && j < b.frames) lines.push(['Sound 2', '#2d6fc0', frameOf(b, j)]);
      let r = null;
      if (rendered && w0 < rendered.frames) lines.push(['Result (render)', '#c0632d', frameOf(rendered, w0)]);
      else if (p && w0 < p.frames) { lines.push(['Result (predicted)', '#c0632d', predictFrame(p, reader(a), reader(b), w0)]); }
      if (p && w0 < p.frames) r = ratios(p, w0);
      for (const [name, colour, fr] of lines) {
        g.strokeStyle = colour; g.lineWidth = name.startsWith('Result') ? 2 : 1.2; g.beginPath(); let first = true;
        const pts = []; for (let c = 1; c < a.bins; c++) { const hz = fr[2 * c + 1]; if (hz > 0 && hz < nyq) pts.push([X(hz), Y(fr[2 * c])]); }
        pts.sort((u, v) => u[0] - v[0]); for (const [x, y] of pts) { first ? g.moveTo(x, y) : g.lineTo(x, y); first = false; } g.stroke();
      }
      g.lineWidth = 1; let lx = 44; for (const [name, colour] of lines) { g.fillStyle = colour; g.fillText(name, lx, 12); lx += g.measureText(name).width + 16; }
      info.textContent = 'Cursor ' + seconds(cursor) + ' · output window ' + w0 + (j >= 0 && b ? ' · sound 2 window ' + j : '') +
        (r ? ' · amplitude ' + Math.round(r.amp * 100) + '% and frequency ' + Math.round(r.frq * 100) + '% of the way to sound 2' : '');
    }
    function hit(e) {
      const rect = map.getBoundingClientRect(), x = e.clientX - rect.left, y = e.clientY - rect.top, p = P();
      const row = Object.keys(top).find(k => k !== 'axis' && y >= top[k][0] && y <= top[k][0] + top[k][1]);
      if (A() && B() && (row === 'amp' || row === 'frq')) {
        const [y0, h] = top[row], [S0, E, e1] = row === 'amp' ? [s.as, s.ae, s.expa] : [s.fs, s.fe, s.expf];
        const hy = r => y0 + h - 4 - r * (h - 8), mid = S0 + (E - S0) / 4;
        const near = [['start', S0, 0], ['end', E, 1], ['bend', mid, shape(ctx.mode, .25, e1)]].map(([kind, t, r]) => ({kind, d: Math.hypot(xOf(t) - x, hy(r) - y)})).sort((u, v) => u.d - v.d)[0];
        if (near.d < 12) return {row, kind: near.kind, x, y};
      }
      if (A() && B() && row === 'two') return {row, kind: 'stagger', x, start: s.stagger, times: {as: s.as, ae: s.ae, fs: s.fs, fe: s.fe}};
      return {row: 'cursor', x};
    }
    function pointerDown(e) {
      if (e.button !== 0 || !A()) return;
      drag = hit(e); if (drag.row !== 'cursor') frozen = span(); map.setPointerCapture(e.pointerId); pointerMove(e);
    }
    function pointerMove(e) {
      const rect = map.getBoundingClientRect(), x = e.clientX - rect.left, y = e.clientY - rect.top;
      if (!drag) { const h = hit(e); map.style.cursor = h.row === 'cursor' ? 'crosshair' : h.kind === 'bend' ? 'ns-resize' : 'ew-resize'; return; }
      const a = A(), b = B(), ft = frameTime(a), t = tOf(x);
      if (drag.row === 'cursor') { cursor = t; if (audio && !audio.paused) audio.currentTime = Math.max(0, cursor - (view.playing === 'two' ? s.stagger : 0)); draw(); return; }
      if (drag.kind === 'stagger') {
        // Sound 2 must enter early enough to leave room for a morph inside both sounds.
        const st = clamp(drag.start + (x - drag.x) / (W() - L - R) * span(), 0, Math.max(0, a.d - 3 * ft)), d = st - drag.start;
        const times = follow.checked ? Object.fromEntries(Object.entries(drag.times).map(([k, v]) => [k, v + d])) : {...drag.times};
        set({stagger: st, ...legal(times, st)});
        return;
      }
      const ids = drag.row === 'amp' ? ['as', 'ae', 'expa'] : ['fs', 'fe', 'expf'], other = drag.row === 'amp' ? ['fs', 'fe', 'expf'] : ['as', 'ae', 'expa'];
      const out = {};
      const [o0, o1] = [s.stagger, Math.min(a.d, s.stagger + b.d)];   // CDP's limits (check_consistency_of_morph_params)
      if (drag.kind === 'start') out[ids[0]] = clamp(t, o0, Math.min(s[ids[1]], o1) - ft);
      if (drag.kind === 'end') out[ids[1]] = clamp(t, Math.max(s[ids[0]], o0) + ft, o1);
      if (drag.kind === 'bend') {
        const [y0, h] = top[drag.row], want = clamp((y0 + h - 4 - y) / (h - 8), .001, .999);
        let lo = Math.log(.02), hi = Math.log(50);   // bisection: the ratio at a quarter of the span falls as the exponent rises
        for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (shape(ctx.mode, .25, Math.exp(m)) > want) lo = m; else hi = m; }
        out[ids[2]] = clamp(Math.exp((lo + hi) / 2), .02, 50);
      }
      if (link.checked) for (const [i, k] of ids.entries()) if (k in out) out[other[i]] = out[k];
      set({...out, ...legal({as: out.as ?? s.as, ae: out.ae ?? s.ae, fs: out.fs ?? s.fs, fe: out.fe ?? s.fe}, s.stagger)});
    }
    // Morph times moved inside CDP's limits: starts at or after the stagger, ends by the end of both sounds,
    // each end at least one window after its start. A handle dragged too far stops at the limit and stays visible.
    function legal(t, st) {
      const a = A(), b = B(), ft = frameTime(a), o1 = Math.min(a.d, st + b.d), out = {};
      for (const [S0, E] of [['as', 'ae'], ['fs', 'fe']]) {
        out[S0] = clamp(t[S0], st, o1 - ft); out[E] = clamp(t[E], out[S0] + ft, o1);
      }
      return out;
    }
    function pointerUp() { const was = drag; drag = null; if (was && was.row !== 'cursor') { frozen = null; cache.clear(); } draw(); }
    function shapePreset(kind) {
      const a = A(), b = B(); if (!a || !b) return;
      const [o0, o1] = overlap(), Lh = o1 - o0; if (!(Lh > 0)) return;
      const at = f => o0 + f * Lh;
      const presets = {
        together: {as: o0, ae: o1, fs: o0, fe: o1},
        ampFirst: {as: o0, ae: at(.6), fs: at(.4), fe: o1},
        frqFirst: {fs: o0, fe: at(.6), as: at(.4), ae: o1},
        late: {as: at(.6), ae: at(.85), fs: at(.6), fe: at(.85)}
      };
      set({...presets[kind], expa: 1, expf: 1});
    }
    // Start from two sounds: PVOC ANAL mode 1 on both, with the same settings, then load the two analysis files.
    async function analyseBoth(files, points, overlapFactor) {
      if (files.filter(Boolean).length !== 2) { listenMsg.textContent = 'Choose a WAV for each sound.'; return; }
      listenMsg.textContent = 'Analysing both sounds with PVOC ANAL…';
      try {
        const bytes = await Promise.all(files.map(f => f.arrayBuffer().then(x => new Uint8Array(x))));
        const flags = ['-c' + points, '-o' + overlapFactor];
        // CDP refuses two analysis files of different original sample types (16-bit and 24-bit, say). Then every integer
        // sound is first copied as float with modify loudness 1 at gain 1 and the -f output prefix (CDP's float-output
        // option; gain 1 leaves the samples unchanged), so both analyses carry the float type.
        const info = bytes.map(b => CDP.util.parseWave(b)), type = w => w.type + ':' + w.bits;
        let analysed = bytes;
        wavs.convert = type(info[0]) !== type(info[1]) ? info.map(w => w.type !== 3) : [false, false];
        if (wavs.convert.some(Boolean)) {
          listenMsg.textContent = 'The sounds have different sample types: copying them as float with modify loudness 1 (gain 1, -f output)…';
          analysed = [];
          for (const [i, b] of bytes.entries()) analysed.push(wavs.convert[i]
            ? (await CDP.batch(['modify'], [['loudness', '1', '/s.wav', '-f/out.wav', '1']], {'/s.wav': b}).done)[0].bytes : b);
        }
        const outs = await CDP.batch(['pvoc'], analysed.map((_, i) => ['anal', '1', '/s' + (i + 1) + '.wav', '/out.wav', ...flags]),
          {'/s1.wav': analysed[0], '/s2.wav': analysed[1]}).done;
        wavs.one = {name: files[0].name, bytes: bytes[0]}; wavs.two = {name: files[1].name, bytes: bytes[1]}; wavs.flags = flags;
        const stem = n => n.replace(/\.[^.]+$/, '');
        const put = (selector, bytesOut, name) => { const dt = new DataTransfer(); dt.items.add(new File([bytesOut], name)); const input = document.querySelector(selector); input.files = dt.files; input.dispatchEvent(new Event('change')); };
        put('#file', outs[0].bytes, stem(files[0].name) + '.ana');
        await new Promise(r => setTimeout(r, 300));
        put('#lsLoad1', outs[1].bytes, stem(files[1].name) + '.ana');
        listenMsg.textContent = 'Analysed: ' + files.map(f => f.name).join(' and ') + ' (' + (wavs.convert.some(Boolean) ? 'float copies with modify loudness 1, then ' : '') + 'pvoc anal 1 … ' + flags.join(' ') + ').';
      } catch (err) { listenMsg.textContent = 'PVOC ANAL failed: ' + err.message; }
    }
    // Listen: PVOC SYNTH of an analysis file (or the original WAV).
    async function listen(which) {
      const a = which === 'one' ? A() : which === 'two' ? B() : rendered;
      if (!a) return;
      audio.pause(); view.playing = which;
      let wav = which !== 'res' && wavs[which] && wavs[which].name ? wavs[which].bytes : null;
      if (!wav) {
        listenMsg.textContent = 'Resynthesising with PVOC SYNTH…';
        try { wav = (await CDP.batch(['pvoc'], [['synth', '/a.' + a.ext, '/out.wav']], {['/a.' + a.ext]: a.bytes}).done)[0].bytes; }
        catch (err) { listenMsg.textContent = 'PVOC SYNTH failed: ' + err.message; return; }
      }
      if (audio.src) URL.revokeObjectURL(audio.src);
      audio.src = URL.createObjectURL(new Blob([wav], {type: 'audio/wav'}));
      const offset = which === 'two' ? s.stagger : 0;
      audio.currentTime = Math.max(0, cursor - offset); audio.play().catch(() => {});
      listenMsg.textContent = {one: 'Playing sound 1', two: 'Playing sound 2 (cursor follows its place in the output)', res: 'Playing the rendered result'}[which] + (wav === wavs[which]?.bytes ? ' (original WAV).' : ' (pvoc synth).');
      const tick = () => { if (audio.paused) return; cursor = audio.currentTime + offset; draw(); requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    }
    function script() {
      const a = A(), b = B(); if (!a || !b) return;
      const stem = n => n.replace(/\.[^.]+$/, ''), n1 = stem(a.name), n2 = stem(b.name), out = n1 + '-morph';
      const cmd = ctx.command().argv.map(x => x === '/in.' + a.ext ? n1 + '.' + a.ext : x === '/in2.' + b.ext ? n2 + '.' + b.ext : x.startsWith('/out.') ? out + x.slice(4) : x);
      const lines = ['# RTX MORPH · the CDP commands of this morph', '# made ' + new Date().toISOString().slice(0, 10), ''];
      if (wavs.one && wavs.two) [[wavs.one, n1], [wavs.two, n2]].forEach(([w, n], i) => {
        const src = wavs.convert[i] ? n + '-float.wav' : w.name;
        if (wavs.convert[i]) lines.push('modify loudness 1 ' + w.name + ' -f' + src + ' 1');
        lines.push('pvoc anal 1 ' + src + ' ' + n + '.ana ' + wavs.flags.join(' '));
      });
      if (typeNote?.textContent) lines.push('# ' + n2 + '.' + b.ext + ': the page changed its header to record sound 1\'s original sample type (RTXMORPH-003).',
        '# CDP has no command for this; without it morph stops with “Incompatible original-sample-type”.');
      lines.push('morph ' + cmd.join(' '), 'pvoc synth ' + out + '.' + a.ext + ' ' + out + '.wav', '');
      download(out + '.sh', new TextEncoder().encode(lines.join('\n')), 'text/plain');
    }
    const invalidate = () => { cache.clear(); measurePeak(); };
    // RTXMORPH-003: when the two analyses record different original sample types, sound 2 is staged with sound 1's
    // type in its header, so CDP accepts the pair. The note says what was changed.
    function matchTypes() {
      if (typeNote) typeNote.textContent = '';
      const a = A(), b = B(); if (!a || !b || a.ext !== b.ext) return;
      if (!b.unmatched) b.unmatched = b.bytes;   // keep the loaded bytes, so a swap or a new sound 1 starts again from them
      b.bytes = b.unmatched;
      const ta = sampleType(a), tb = sampleType(b);
      if (!ta || !tb || ta === tb) return;
      b.bytes = withTypeOf(a, b); b.originalSampleType = a.originalSampleType;
      if (typeNote) typeNote.textContent = 'Sound 1 was analysed from a ' + typeName(a, ta) + ' sound, sound 2 from a ' + typeName(b, tb) +
        ' one. CDP refuses such a pair, so the page gives CDP a copy of sound 2 whose header records ' + typeName(a, ta) +
        '. The spectral data is unchanged (RTXMORPH-003).';
    }
    return {
      mount(holder) {
        map = el('canvas', {id: 'morphMap', class: 'canvas', style: 'width:100%; height:' + H + 'px; touch-action:none',
          role: 'img', 'aria-label': 'Morph map: sound 1, sound 2 at the stagger, amplitude and frequency interpolation lanes, result'});
        slice = el('canvas', {id: 'morphSlice', class: 'canvas', style: 'width:100%; height:170px', role: 'img', 'aria-label': 'Spectrum slice at the cursor'});
        info = el('p', {class: 'subtle', id: 'morphInfo', role: 'status'});
        link = el('input', {type: 'checkbox', id: 'morphLink'}); follow = el('input', {type: 'checkbox', id: 'morphFollow', checked: true});
        auto = el('input', {type: 'checkbox', id: 'morphAuto', checked: true, onchange: () => draw()});
        updateBtn = el('button', {type: 'button', id: 'morphUpdate', text: 'Update preview', disabled: true, onclick: () => { refresh = true; draw(); }});
        const btn = (text, kind, title) => el('button', {type: 'button', text, title, onclick: () => shapePreset(kind)});
        holder.append(el('h3', {text: 'Morph map'}),
          el('p', {class: 'subtle', text: 'Drag sound 2 sideways to set when it enters (stagger). On each lane, drag the round handles to set where the morph starts and ends, and the square handle up or down to bend the curve (exponent). Click anywhere else to move the cursor. Shaded zones: CDP refuses a start before sound 2 enters and an end after either sound ends.'}),
          el('div', {class: 'controls'}, el('span', {text: 'Shape: '}),
            btn('Together', 'together', 'Amplitude and frequency move over the whole overlap'),
            btn('Amplitude first', 'ampFirst', 'The spectral envelope moves first, then the partial frequencies'),
            btn('Frequency first', 'frqFirst', 'The partial frequencies move first, then the spectral envelope'),
            btn('Late and short', 'late', 'Hold sound 1, then a short morph near the end of the overlap'),
            el('label', {for: 'morphLink'}, link, ' Link amplitude and frequency handles'),
            el('label', {for: 'morphFollow'}, follow, ' Morph times follow sound 2')),
          el('div', {class: 'controls'}, updateBtn, el('label', {for: 'morphAuto'}, auto, ' Update the preview after each change (when a drag ends)')),
          map, slice, info);
        map.onpointerdown = pointerDown; map.onpointermove = pointerMove; map.onpointerup = map.onpointercancel = pointerUp;
        new ResizeObserver(() => { cache.clear(); draw(); }).observe(map);
      },
      mountSource(holder) {
        const chosen = [null, null], names = [];
        const points = el('select', {id: 'morphPoints', 'aria-label': 'FFT points (-c)'}, ...[256, 512, 1024, 2048, 4096, 8192].map(n => new Option(String(n), String(n), n === 1024, n === 1024)));
        const ov = el('select', {id: 'morphOverlap', 'aria-label': 'Overlap (-o)'}, ...[1, 2, 3, 4].map(n => new Option(String(n), String(n), n === 3, n === 3)));
        const go = el('button', {type: 'button', id: 'morphAnalyse', text: 'Analyse both', disabled: true, onclick: () => analyseBoth(chosen, points.value, ov.value)});
        // One button per sound, so the two files can come from different folders. Both are analysed with the same settings.
        const pick = i => {
          const input = el('input', {type: 'file', accept: '.wav,.wave,audio/wav', id: 'morphWav' + (i + 1), 'aria-label': 'WAV for sound ' + (i + 1)});
          names[i] = el('span', {class: 'subtle', id: 'morphWavName' + (i + 1), text: 'none'});
          input.onchange = () => {
            const f = input.files[0]; input.value = ''; if (!f) return;
            chosen[i] = f; names[i].textContent = f.name; go.disabled = !chosen[0] || !chosen[1];
            if (chosen[0] && chosen[1]) analyseBoth(chosen, points.value, ov.value);
          };
          return el('div', {class: 'controls'}, el('b', {text: (i + 1) + ' · Sound ' + (i + 1) + (i ? ' (infile2)' : ' (infile)')}),
            el('label', {class: 'button'}, 'Choose WAV', input), names[i]);
        };
        typeNote = el('p', {class: 'subtle', id: 'morphTypeNote', role: 'status'});
        holder.append(el('div', {class: 'labelled-sources'}, el('h3', {text: 'Start from two sounds'}),
          el('p', {class: 'subtle', text: 'Choose a mono WAV for each sound. When both are chosen, the page runs pvoc anal 1 on both with the same settings and loads the results as sound 1 and sound 2 above. Changing the FFT settings needs Analyse both again.'}),
          pick(0), pick(1),
          el('div', {class: 'controls'}, el('label', {text: 'FFT points (-c points, 2–8192) '}, points), el('label', {text: 'Overlap (-o overlap, 1–4) '}, ov), go), typeNote));
        // Two prepared sounds handed over by RTX MORPH WORKSPACE (“Open in RTX MORPH”): load them as if chosen here.
        if (/[?&]from=workspace\b/.test(location.search)) CDP.handoff.takeFiles('morph-pair').then(files => {
          if (!files) return;
          Object.entries(files).slice(0, 2).forEach(([name, bytes], i) => {
            const dt = new DataTransfer(); dt.items.add(new File([bytes], name, {type: 'audio/wav'}));
            const input = document.getElementById('morphWav' + (i + 1)); input.files = dt.files; input.dispatchEvent(new Event('change'));
          });
        });
      },
      mountResult(holder) {
        audio = new Audio(); view = {playing: null}; listenMsg = el('span', {class: 'subtle', id: 'morphListenMsg', role: 'status'});
        const play = (text, which) => el('button', {type: 'button', text, id: 'morphListen-' + which, onclick: () => listen(which)});
        holder.append(el('div', {}, el('h3', {text: 'Listen and export'}),
          el('div', {class: 'controls'}, play('▶ Sound 1', 'one'), play('▶ Sound 2', 'two'), play('▶ Result', 'res'),
            el('button', {type: 'button', text: 'Stop', onclick: () => audio.pause()}),
            el('button', {type: 'button', id: 'morphScript', text: 'Download command script', onclick: script})),
          el('p', {class: 'subtle', text: 'Playback starts at the cursor. Analysis files are resynthesised with pvoc synth; the script holds the full chain of CDP commands.'}), listenMsg));
      },
      sourceLoaded() { rendered = null; invalidate(); draw(); },
      update() {
        // A new sound 2 (or a swap): re-measure, and fit the morph to the overlap when the current times are refused.
        const b = B(), key = (A()?.name || '') + (b?.name || '') + (b?.frames || '');
        if (key !== this.lastKey) {
          this.lastKey = key; rendered = null; preview = null; invalidate();
          matchTypes();
          if (A() && b && check(s, ctx)) shapePreset('together');
          ctx.update();   // the source check runs again with the matched header
          return;
        }
        cursor = Math.min(cursor, span()); draw();
      },
      rendered(data) {
        try { rendered = CDP.analysisSource.parse(data.out); rendered.name = 'result'; } catch { rendered = null; }
        cache.clear(); draw();
        const p = P(); if (!rendered || !p) return;
        // Compare CDP's frames with the prediction (float32 rounding only).
        const A0 = reader(A()), B0 = reader(B()), R0 = reader(rendered); let worst = 0;
        for (let w = 0; w < Math.min(p.frames, rendered.frames); w++) {
          const f = predictFrame(p, A0, B0, w);
          for (let c = 0; c < rendered.bins; c++) for (const [k, get] of [[0, R0.amp], [1, R0.frq]]) worst = Math.max(worst, Math.abs(get(w, c) - f[2 * c + k]) / Math.max(1, Math.abs(f[2 * c + k])));
        }
        this.lastCompare = {predicted: p.frames, rendered: rendered.frames, worst};
        const extra = rendered.frames - p.frames;
        return 'Rendered · ' + rendered.frames + ' frames · ' + (worst < 1e-5 ? 'matches the prediction' : 'differs from the prediction (' + worst.toExponential(1) + ')') +
          (extra > 0 ? ' · CDP added ' + extra + ' repeated frames at the end (RTXMORPH-001)' : extra < 0 ? ' · CDP dropped the last ' + -extra + ' frames (RTXMORPH-001)' : '');
      },
      predict: w => predictFrame(P(), reader(A()), reader(B()), w), plan: () => P(), get comparison() { return this.lastCompare; },
      laneRatio: w => ratios(P(), w)
    };
  };

  function check(st, c) {
    const a = c.source, b = second();
    if (!a || !b) return '';
    const d1 = a.d, d2 = b.d + st.stagger;
    if (st.as < st.stagger || st.fs < st.stagger) return 'CDP: “start of amp or frq interpolation is set before entry of 2nd soundfile.” Start the morph at or after the stagger (' + fmt(st.stagger, 4) + ' s).';
    if (st.ae > d1 || st.ae > d2 || st.fe > d1 || st.fe > d2) return 'CDP: “end of amp or frq interpolation is beyond end of one of soundfiles.” End it by ' + fmt(Math.min(d1, d2), 4) + ' s.';
    if (st.ae <= st.as) return 'CDP: “amp interpolation starttime is after (or equal to) its endtime.”';
    if (st.fe <= st.fs) return 'CDP: “frq interpolation starttime is after (or equal to) its endtime.”';
    return '';
  }

  const result = S.result('Morphed analysis');
  S.process('MORPH', 'rtxmorph', 'morph', 'morph', {
    ...result,
    title: 'RTX MORPH', downloadSuffix: 'rtxmorph',
    paths: {cdp: 'Spectral domain › MORPH › MORPH MORPH · RTX morph map', command: 'morph morph'},
    intro: 'Morph sound 1 into sound 2. Place the two sounds and draw the morph on the map; the page predicts the result frame by frame with CDP’s own rules, and every render is the plain morph morph command.',
    modes: S.modes('Linear interpolation (exponent curve)', 'Cosinusoidal interpolation (warped by the exponent)'),
    params: [
      time('as', 'Amplitude morph start', 'as', [0, lastStart], '0 to the start of the last window of sound 1'),
      time('ae', 'Amplitude morph end', 'ae', [(d, r, c, a) => 2 * frameTime(a), 32767], 'two windows upward, by the end of both sounds'),
      time('fs', 'Frequency morph start', 'fs', [0, lastStart], '0 to the start of the last window of sound 1'),
      time('fe', 'Frequency morph end', 'fe', [(d, r, c, a) => 2 * frameTime(a), 32767], 'two windows upward, by the end of both sounds'),
      S.number('expa', 'Amplitude exponent', [.02, 50], 1, '', {native: 'expa', rangeText: '0.02 to 50; 1 straight in mode 1'}),
      S.number('expf', 'Frequency exponent', [.02, 50], 1, '', {native: 'expf', rangeText: '0.02 to 50; 1 straight in mode 1'}),
      time('stagger', 'Entry of sound 2', 'stagger', [0, lastStart], '0 to the start of the last window of sound 1')
    ].map(p => p.id === 'stagger' ? {...p, flag: '-s', omitWhen: st => st.stagger === 0} : p),
    argv: ['as', 'ae', 'fs', 'fe', 'expa', 'expf', 'stagger'],
    modules: [...result.modules, {use: 'labelledSources', analysis: true, swap: true, roles: ['Sound 1 (infile)', 'Sound 2 (infile2)']}, {use: 'morphMap'}],
    check,
    readout: (st, c) => { const m = c.module('morphMap'), p = m?.plan(); return p ? 'Predicted output: ' + p.frames + ' windows, ' + seconds(p.frames * p.ft) + ', ending with the end of sound 2' + (st.stagger ? ' (it enters at ' + seconds(st.stagger) + ')' : '') + '. CDP may add or drop a few frames at the end (RTXMORPH-001).' : ''; },
    notes: [
      {id: 'RTX', text: 'RTX page: the interface and workflow are new; the render is CDP MORPH MORPH unchanged. Presets share the process id cdp.morph.morph with the faithful MORPH page.'},
      {id: 'RTXMORPH-001', text: 'The length of CDP’s output is not exactly the end of sound 2. The last partial buffer is written with the count of sound 1’s buffer position, which stops advancing once sound 1 is no longer read (specmorph in morph.c). Depending on the buffer positions CDP adds frames that repeat frames from about 20 windows earlier, or drops the last frames. Measured with cdp-wasm 0.7.0: +13, +9 and +15 frames with two short test sounds, −4 frames with a speech sound. The frames CDP does write match the prediction. The map shades added frames on the rendered result; the status line gives the difference.'},
      {id: 'RTXMORPH-003', text: 'CDP refuses two analysis files made from sounds of different sample types (“Incompatible original-sample-type”), for example a 16-bit and a 24-bit WAV. It compares only a header field: the original sampsize property of a .ana file, or the source format and bits per sample of a .pvx file. The spectral data does not depend on it. When the types differ, this page gives CDP a copy of sound 2 with sound 1’s type in that field and says so under Start from two sounds. The faithful MORPH page shows CDP’s error.'},
      {id: 'RTXMORPH-002', text: 'After the morph ends CDP reads no more of sound 1: the output continues with sound 2 to its end, and the rest of sound 1 is dropped. Before sound 2 enters the output is sound 1 unchanged.'}
    ]
  });
})();
