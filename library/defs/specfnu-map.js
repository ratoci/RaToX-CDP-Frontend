// SPECFNU+ · Formant map (process-specific interface module, CDP.modules.formantMap).
// The source spectrogram with CDP's own formant analysis drawn over it: SPECFNU mode 21 prints, per analysis window,
// "trough PEAK-1 trough PEAK-2 trough PEAK-3 trough PEAK-4 trough" (Hz). The page runs it on load and when -s changes,
// with the SPECFNU-001 fault layer (CDP closes the text file twice after writing it; trapAfter reads the finished file).
// The pitch line is REPITCH GETPITCH mode 2 (time/Hz breakpoints). After a render the same two analyses run on the
// result, so Source / Result / Both compare CDP's analysis before and after.
// Mode layers: 1 click formants for -o; 2 click a peak (or the trough above it: -t) as centre; 6 click a formant to switch
// it off (formantlist); 8 drag a formant (movN at the cursor); 9 draw the new path of a formant (frq1–frq4); 11, 12 drag
// the shifted pitch line (octshift, transpos); 13 drag the shifted lowest partial (frqshift); 14 drag the spacing line
// (respace); 11–19 drag locut / hicut; 15–18 drag lopch / hipch; 16 shows about; 7, 17, 18, 23 draw the pitch field,
// 17, 18 with the nearest field pitch under the pitch line (a guide: CDP also smooths transitions unless -n).
// Options: none. Reads ctx.module('pitchfield') for mode 17.
(() => {
  const {el, surface, line, clamp, fmt, seconds} = CDP.util;
  const left = 51, top = 10, right = 12, bottom = 25;
  const INK = ['#ff8a65', '#ffd54f', '#81c784', '#64b5f6'], TROUGH = '#e8efe766', PITCH = '#f4f6f2';
  const position = (hz, nyquist) => Math.log1p(Math.max(0, hz) / 20) / Math.log1p(nyquist / 20);
  const midiOf = hz => 69 + 12 * Math.log2(hz / 440), hzOf = m => 440 * 2 ** ((m - 69) / 12);

  // Same raster as STRANGE SHIFT (strange-shift-spectrum.js): loudest partial per pixel from the paired amp/frq data.
  function spectrogram(source) {
    const {bytes, frames, bins, rate} = source;
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let at = 12;
    while (at + 8 < bytes.length && view.getUint32(at) !== 0x64617461) at += 8 + view.getUint32(at + 4, true) + view.getUint32(at + 4, true) % 2;
    const start = at + 8, w = Math.min(512, frames), h = 220, nyquist = rate / 2, peaks = new Float32Array(w * h);
    let max = 0;
    for (let x = 0; x < w; x++) {
      const first = Math.floor(x * frames / w), last = Math.floor((x + 1) * frames / w) - 1;
      for (let frame = first; frame <= last; frame += Math.max(1, last - first)) {
        const base = start + frame * bins * 8;
        if (base + bins * 8 > bytes.length) break;
        for (let i = 0; i < bins; i++) {
          const amp = view.getFloat32(base + i * 8, true), hz = Math.abs(view.getFloat32(base + i * 8 + 4, true));
          if (!(amp > 0) || !Number.isFinite(amp) || !(hz <= nyquist)) continue;
          const pixel = Math.round((1 - position(hz, nyquist)) * (h - 1)) * w + x;
          if (amp > peaks[pixel]) peaks[pixel] = amp;
          if (amp > max) max = amp;
        }
      }
    }
    const image = document.createElement('canvas');
    image.width = w; image.height = h;
    const c = image.getContext('2d'), pixels = c.createImageData(w, h);
    for (let i = 0; i < peaks.length; i++) {
      const v = max ? clamp(1 + Math.log10(peaks[i] / max) / 3, 0, 1) : 0;
      pixels.data.set([20 + 90 * v, 34 + 110 * v, 38 + 92 * v, 255], i * 4);
    }
    c.putImageData(pixels, 0, 0);
    return image;
  }

  // Mode 21 text → [{t, f: [P1..P4], tr: [T0..T4]}]; one row per analysis window.
  function parsePeaks(text, frameRate) {
    return text.trim().split(/\r?\n/).map(r => r.trim().split(/\s+/).map(Number)).filter(r => r.length >= 9 && r.every(Number.isFinite))
      .map((r, i) => ({t: i / frameRate, f: [r[1], r[3], r[5], r[7]], tr: [r[0], r[2], r[4], r[6], r[8]]}));
  }
  const parseBrk = text => text.trim().split(/\r?\n/).map(r => r.trim().split(/\s+/).map(Number)).filter(r => r.length >= 2 && r.every(Number.isFinite));
  // Value of a breakpoint table at time t; a straight line between rows.
  function brkAt(rows, t) {
    if (!rows?.length) return null;
    let lo = 0, hi = rows.length - 1;
    if (t <= rows[0][0]) return rows[0][1];
    if (t >= rows[hi][0]) return rows[hi][1];
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (rows[m][0] <= t) lo = m; else hi = m; }
    const [a, u] = rows[lo], [b, v] = rows[hi];
    return u > 0 && v > 0 ? u + (v - u) * (t - a) / (b - a) : (t - a < b - t ? u : v);
  }
  const rowAt = (rows, t) => rows?.length ? rows[clamp(Math.round(t / (rows[1]?.t || 1) ), 0, rows.length - 1)] : null;

  // Pitch field text (#HS #HF #THF #SCALE #ELACS, specfnu.c handle_the_pquantise_special_data) → pitches (MIDI) at time t.
  function fieldAt(text, t) {
    const lines = (text || '').split(/\r?\n/).map(r => r.trim()).filter(r => r && !r.startsWith(';'));
    const at = Math.max(0, lines.findIndex(r => r.startsWith('#'))), marker = lines[at], nums = lines.slice(at + 1).join(' ').split(/\s+/).filter(Boolean).map(Number);
    const octaves = list => { const out = []; for (const p of list) for (let o = -10; o <= 10; o++) { const q = p + 12 * o; if (q >= 0 && q <= 127) out.push(q); } return out; };
    const scale = (size, div, ref) => { const out = []; if (!(size > 0 && div > 0)) return out; const step = size / div; for (let q = ref % step; q <= 127; q += step) if (q >= 0) out.push(q); return out; };
    if (marker === '#HS') return nums;
    if (marker === '#HF') return octaves(nums);
    if (marker === '#SCALE') return scale(12, Math.round(nums[0] ?? 12), nums[1] ?? 60);
    if (marker === '#ELACS') return scale(Math.round(nums[0] ?? 12), Math.round(nums[1] ?? 12), nums[2] ?? 60);
    if (marker === '#THF') {
      const rows = lines.slice(at + 1).map(r => r.split(/\s+/).map(Number));
      let row = rows[0];
      for (const r of rows) if (r[0] <= t) row = r;
      return row ? row.slice(1) : [];
    }
    return [];
  }
  const RECOLOUR = [11, 12, 13, 14, 15, 16, 17, 18, 19], PITCHED = [15, 16, 17, 18];
  const FIELD = {7: 'filterdata', 17: 'pitchfield', 18: 'hffile', 23: 'hffile'};   // the text module holding each mode's pitch field
  const nearest = (list, m) => list.reduce((best, p) => Math.abs(p - m) < Math.abs(best - m) ? p : best, list[0]);

  // MODULE: Formant map. Shows the sonogram with formants and pitch found by CDP; the lines can be dragged in the
  // modes that use them.
  CDP.modules.formantMap = ctx => {
    let plot, readout, viewSel, status, tools, raster, rasterOf, drag, pending, active = 0, revision = 0;
    const data = {source: null, result: null};   // {peaks, pitch, short}
    const nyquist = () => ctx.rate / 2;
    const W = () => plot.clientWidth, H = () => plot.clientHeight;
    const xFor = t => left + (t / ctx.d) * (W() - left - right);
    const yFor = hz => top + (1 - position(clamp(hz, 0, nyquist()), nyquist())) * (H() - top - bottom);
    const timeFor = x => clamp((x - left) / (W() - left - right), 0, 1) * ctx.d;
    const hzFor = y => 20 * Math.expm1(clamp(1 - (y - top) / (H() - top - bottom), 0, 1) * Math.log1p(nyquist() / 20));
    const off = () => String(ctx.state.formantlist ?? '');
    const curve = id => t => ctx.curves.valueAt(id, t);
    const view = () => viewSel?.value || 'source';

    // Finds the formant peaks (SPECFNU 21) and the pitch (GETPITCH 2) of the source or the result.
    async function analyse(which, bytes, ext) {
      const short = !!ctx.state.short, request = ++revision, path = '/in.' + (ext || 'ana');
      status.textContent = 'Running specfnu specfnu 21 and repitch getpitch 2 on the ' + which + '…';
      try {
        const peaksRun = CDP.batch(['specfnu'], [['specfnu', '21', path, '/out.txt', ...(short ? ['-s'] : [])]], {[path]: bytes}, null,
          {outPattern: '^out\\.txt$', trapAfter: 'INFO: Writing output'});
        const pitchRun = CDP.batch(['repitch'], [['getpitch', '2', path, '/out.wav', '/pitch.txt']], {[path]: bytes}, null, {outPattern: '^pitch\\.txt$'});
        const [p, q] = await Promise.allSettled([peaksRun.done, pitchRun.done]);
        if (request !== revision && which === 'source') return;
        if (p.status === 'rejected') throw p.reason;
        const dec = new TextDecoder(), frameRate = ctx.source.frameRate;
        data[which] = {peaks: parsePeaks(dec.decode(p.value[0].bytes), frameRate), pitch: q.status === 'fulfilled' ? parseBrk(dec.decode(q.value[0].bytes)) : null, short};
        status.textContent = 'Formants: CDP specfnu mode 21' + (short ? ' -s' : '') + ' on the ' + which + ' (' + data[which].peaks.length + ' windows)' +
          (data[which].pitch ? ' · pitch: repitch getpitch 2' : ' · no pitch found (' + (q.reason?.message || '').split('\n')[0] + ')') + '.';
      } catch (e) {
        data[which] = null;
        status.textContent = 'Formant analysis failed: ' + e.message.split('\n').slice(-2).join(' ');
      }
      redraw();
    }
    const analyseSource = () => { if (ctx.source) analyse('source', ctx.source.bytes, ctx.source.ext); };

    // Draws the formant and pitch tracks.
    function drawTracks(c, d, dashed) {
      if (!d?.peaks?.length) return;
      const step = Math.max(1, Math.floor(d.peaks.length / (W() - left - right)));
      c.setLineDash(dashed ? [5, 4] : []);
      c.fillStyle = TROUGH;   // troughs as dots: CDP's trough values jump (0 Hz below F1 in unvoiced windows)
      for (let i = 0; i < d.peaks.length; i += step) for (const hz of d.peaks[i].tr) if (hz > 0) c.fillRect(xFor(d.peaks[i].t) - 1, yFor(hz) - 1, 2, 2);
      for (let k = 0; k < 4; k++) {
        const silenced = ctx.mode === 6 && off().includes(String(k + 1)) && !dashed;
        c.beginPath();
        for (let i = 0; i < d.peaks.length; i += step) { const r = d.peaks[i]; const x = xFor(r.t), y = yFor(r.f[k]); i ? c.lineTo(x, y) : c.moveTo(x, y); }
        c.strokeStyle = silenced ? '#8a8a8a' : INK[k]; c.lineWidth = active === k && ctx.mode === 9 ? 2.6 : 1.8;
        c.globalAlpha = silenced ? 0.45 : ctx.mode === 9 && !dashed ? 0.55 : 1; c.stroke(); c.globalAlpha = 1;
      }
      if (d.pitch?.length) {
        c.beginPath(); let pen = false;
        for (const [t, hz] of d.pitch) { if (!(hz > 0)) { pen = false; continue; } pen ? c.lineTo(xFor(t), yFor(hz)) : c.moveTo(xFor(t), yFor(hz)); pen = true; }
        c.strokeStyle = PITCH; c.lineWidth = 1.4; c.stroke();
      }
      c.setLineDash([]);
    }

    // Draws one line over the visible time.
    function polyline(c, f, ink, width = 2, dash = []) {
      c.beginPath(); let pen = false;
      for (let px = left; px <= W() - right; px += 2) {
        const hz = f(timeFor(px)); if (!(hz > 0)) { pen = false; continue; }
        pen ? c.lineTo(px, yFor(hz)) : c.moveTo(px, yFor(hz)); pen = true;
      }
      c.setLineDash(dash); c.strokeStyle = ink; c.lineWidth = width; c.stroke(); c.setLineDash([]);
    }

    function draw() {
      if (!plot) return;
      const box = surface(plot); if (!box) return;
      const {ctx: c, w, h} = box, end = h - bottom;
      plot.dataset.nyquist = nyquist();
      c.fillStyle = '#142629'; c.fillRect(0, 0, w, h);
      if (!ctx.source) { readout.textContent = 'Load a mono WAV, .ana or .pvx to see its formants.'; return; }
      if (rasterOf !== ctx.source) { rasterOf = ctx.source; raster = spectrogram(ctx.source); }
      c.drawImage(raster, left, top, w - left - right, end - top);
      c.font = '11px ui-monospace, monospace'; c.fillStyle = '#d1ddd3'; c.textAlign = 'right';
      let previous = end + 16;
      for (const hz of [50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000]) {
        const row = yFor(hz); if (hz > nyquist() || previous - row < 14) continue; previous = row;
        line(c, left, row, w - right, row, '#80958c44'); c.fillText(hz >= 1000 ? hz / 1000 + 'k' : hz, left - 6, row + 4);
      }
      c.textAlign = 'left'; c.fillText('Hz', 8, 15); c.fillText('0 s', left, h - 7); c.textAlign = 'right'; c.fillText(seconds(ctx.d), w - right, h - 7);
      const v = view(), src = data.source, res = data.result;
      if (v !== 'result') drawTracks(c, src, false);
      if (v !== 'source') drawTracks(c, res, v === 'both');
      const m = ctx.mode, cursor = clamp(ctx.curves?.cursor ?? 0, 0, ctx.d), pitchAt = t => brkAt(src?.pitch, t);
      if (m === 9 && ctx.curves) for (let k = 0; k < 4; k++) polyline(c, curve('frq' + (k + 1)), INK[k], active === k ? 3 : 2, [7, 4]);
      if (m === 12 && ctx.curves && src?.pitch) polyline(c, t => { const p = pitchAt(t); return p > 0 ? p * 2 ** (curve('transpos')(t) / 12) : 0; }, '#ff80ff', 2.2, [7, 4]);
      if (m === 8 && ctx.curves && src?.peaks) for (let k = 0; k < 4; k++) polyline(c, t => { const r = rowAt(src.peaks, t); return r ? r.f[k] + curve('mov' + (k + 1))(t) : 0; }, INK[k], 2, [7, 4]);
      if (m === 11 && ctx.curves && src?.pitch) polyline(c, t => { const p = pitchAt(t); return p > 0 ? p * 2 ** Math.round(curve('octshift')(t)) : 0; }, '#ff80ff', 2.2, [7, 4]);
      if (m === 13 && ctx.curves && src?.pitch) polyline(c, t => { const p = pitchAt(t); return p > 0 ? p + curve('frqshift')(t) : 0; }, '#ff80ff', 2.2, [7, 4]);
      if (m === 14 && ctx.curves) polyline(c, curve('respace'), '#ff80ff', 2.2, [7, 4]);
      if (m === 16 && ctx.curves) polyline(c, t => { const a = curve('about')(t); return a > 0 ? hzOf(a) : 0; }, '#9fe3ff', 1.6, [3, 3]);
      if (PITCHED.includes(m)) for (const id of ['lopch', 'hipch']) { const y = yFor(hzOf(ctx.state[id])); line(c, left, y, w - right, y, '#9fe3ff88', 1); c.fillStyle = '#9fe3ff'; c.textAlign = 'right'; c.fillText(id + ' ' + fmt(ctx.state[id], 1), w - right - 4, y - 4); }
      if (RECOLOUR.includes(m)) for (const id of ['locut', 'hicut']) { const y = yFor(ctx.state[id]); line(c, left, y, w - right, y, '#ffb4b4', 1.5); c.fillStyle = '#ffb4b4'; c.textAlign = 'left'; c.fillText(id + ' ' + fmt(ctx.state[id], 0) + ' Hz', left + 4, y - 4); }
      if (FIELD[m] && ctx.module(FIELD[m])?.text) {
        const text = ctx.module(FIELD[m]).text() || '';
        for (const p of fieldAt(text, cursor)) { const y = yFor(hzOf(p)); if (y > top && y < end) line(c, left, y, w - right, y, '#c9a2ff55'); }
        if ((m === 17 || m === 18) && src?.pitch) polyline(c, t => { const p = pitchAt(t), list = fieldAt(text, t); return p > 0 && list.length ? hzOf(nearest(list, midiOf(p))) : 0; }, '#c9a2ff', 2.2, [7, 4]);
      }
      line(c, xFor(cursor), top, xFor(cursor), end, '#eff4e9aa');
      const r = rowAt(src?.peaks, cursor), p = pitchAt(cursor);
      readout.textContent = seconds(cursor) + (r ? ' · ' + r.f.map((f, k) => 'F' + (k + 1) + ' ' + fmt(f, 0)).join(' · ') + ' Hz' : '') + (p > 0 ? ' · pitch ' + fmt(p, 1) + ' Hz' : '');
      tools.hidden = m !== 9;
    }
    function redraw() { if (!plot || pending) return; pending = requestAnimationFrame(() => { pending = 0; draw(); }); }
    const coords = e => { const b = plot.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    const changed = () => { ctx.markChanged(); ctx.update(); redraw(); };

    // Mode 9: copy CDP's measured track of the active formant into its frqN lane (one point per 50 ms).
    function copyTrack() {
      const d = data.source; if (!d?.peaks?.length) return;
      const lane = ctx.curves.lane('frq' + (active + 1)), step = Math.max(1, Math.round(0.05 / (d.peaks[1]?.t || 0.05)));
      lane.curve = true; lane.points = d.peaks.filter((_, i) => i % step === 0).map(r => ({t: r.t, v: clamp(r.f[active], 10, 8000)}));
      ctx.curves.sync(); changed();
    }

    // Pointer down: grabs what the mode allows, such as a formant line, a pitch limit or a cut-off.
    function pointerDown(e) {
      if (e.button !== 0 || !ctx.source || !ctx.curves) return;
      const [px, py] = coords(e); if (px < left || px > W() - right || py < top || py > H() - bottom) return;
      const t = timeFor(px), m = ctx.mode;
      ctx.curves.fromSource(t);
      const r = rowAt(data.source?.peaks, t);
      if ((m === 1 || m === 2) && r) {
        const peak = r.f.map((f, i) => ({i, d: Math.abs(yFor(f) - py)})).sort((a, b) => a.d - b.d)[0];
        const trough = r.tr.slice(1).map((f, i) => ({i, d: Math.abs(yFor(f) - py)})).sort((a, b) => a.d - b.d)[0];
        if (m === 2 && (peak.d <= 12 || trough.d <= 12)) {
          const onTrough = trough.d < peak.d - 4 && trough.i < 4,   // a trough must be clearly nearer: CDP troughs can lie a few px from peaks
                k = onTrough ? trough.i : peak.i;
          ctx.state.centre = k + 1; ctx.state.aroundTrough = onTrough; ctx.touch('centre'); ctx.touch('aroundTrough'); ctx.sync(); changed();
        } else if (m === 1 && peak.d <= 12) {
          const set = new Set(String(ctx.state.off || '').replace('0', '').split('').filter(Boolean)), n = String(peak.i + 1);
          set.has(n) ? set.delete(n) : set.add(n);
          if (set.size === 4) { status.textContent = 'CDP accepts one to three formants for -o.'; return; }
          ctx.state.off = Number([...set].sort().join('') || 0); ctx.touch('off'); ctx.sync(); changed();
        }
      } else if (m === 8 && r) {
        const k = r.f.map((f, i) => ({i, d: Math.abs(yFor(f + curve('mov' + (i + 1))(t)) - py)})).sort((a, b) => a.d - b.d)[0];
        if (k.d <= 12) drag = {kind: 'move', k: k.i};
      } else if (m === 6 && r) {
        const k = r.f.map((f, i) => ({i, d: Math.abs(yFor(f) - py)})).sort((a, b) => a.d - b.d)[0];
        if (k.d <= 12) {
          const set = new Set(off().split('').filter(Boolean)), n = String(k.i + 1);
          set.has(n) ? set.delete(n) : set.add(n);
          if (set.size === 0 || set.size === 4) { status.textContent = 'CDP needs one to three formants to suppress.'; return; }
          ctx.state.formantlist = Number([...set].sort().join('')); ctx.touch('formantlist'); ctx.sync(); changed();
        }
      } else if (m === 9) {
        const hit = [0, 1, 2, 3].map(i => ({i, d: Math.abs(yFor(curve('frq' + (i + 1))(t)) - py)})).sort((a, b) => a.d - b.d)[0];
        if (hit.d <= 12) active = hit.i;
        drag = {kind: 'draw', id: 'frq' + (active + 1), last: px};
        const lane = ctx.curves.lane(drag.id);
        if (!lane.curve) { lane.curve = true; lane.points = [{t: 0, v: lane.value}, {t: ctx.d, v: lane.value}]; }
        paint(t, t, clamp(hzFor(py), 10, 8000));
      } else if (RECOLOUR.includes(m) || PITCHED.includes(m)) {
        const p = brkAt(data.source?.pitch, t);
        const ids = [...(RECOLOUR.includes(m) ? ['locut', 'hicut'] : []), ...(PITCHED.includes(m) ? ['lopch', 'hipch'] : [])];
        const lines = ids.map(id => ({id, d: Math.abs(yFor(/pch$/.test(id) ? hzOf(ctx.state[id]) : ctx.state[id]) - py)})).sort((a, b) => a.d - b.d)[0];
        if (lines && lines.d <= 8) drag = {kind: 'cut', id: lines.id};
        else if (m === 14) drag = {kind: 'value', id: 'respace', hz: true};
        else if (m === 13 && p > 0) drag = {kind: 'value', id: 'frqshift', base: p};
        else if ((m === 11 || m === 12) && p > 0) drag = {kind: 'transpose', pitch: p, id: m === 11 ? 'octshift' : 'transpos'};
      }
      if (drag) plot.setPointerCapture(e.pointerId);
      redraw();
    }
    // Replace the lane's points between t0 and t1 with one at t1 (drawing at about one point per 20 ms).
    function paint(t0, t1, hz) {
      const lane = ctx.curves.lane(drag.id), [a, b] = t0 < t1 ? [t0, t1] : [t1, t0];
      lane.points = lane.points.filter(n => n.t < a - 1e-9 || n.t > b + 1e-9 || n.t === 0 || Math.abs(n.t - ctx.d) < 1e-9);
      const node = lane.points.find(n => Math.abs(n.t - t1) < 1e-6);
      if (node) node.v = Math.round(hz); else lane.points.push({t: t1, v: Math.round(hz)});
      lane.points.sort((x, y) => x.t - y.t);
    }
    // Dragging draws or moves the grabbed line.
    function pointerMove(e) {
      if (!drag) return;
      const [px, py] = coords(e), t = timeFor(px);
      if (drag.kind === 'draw') {
        if (Math.abs(timeFor(px) - timeFor(drag.last)) < 0.02) return;
        paint(timeFor(drag.last), t, clamp(hzFor(py), 10, 8000)); drag.last = px; ctx.curves.sync(); changed();
      } else if (drag.kind === 'cut') {
        const pitchLine = /pch$/.test(drag.id);
        ctx.state[drag.id] = pitchLine ? Math.round(clamp(midiOf(hzFor(py)), 4, 127) * 10) / 10 : Math.round(clamp(hzFor(py), drag.id === 'locut' ? 0 : 50, 10000));
        ctx.touch(drag.id); ctx.sync(); changed();
      } else if (drag.kind === 'transpose') {
        const semis = clamp(12 * Math.log2(hzFor(py) / drag.pitch), -48, 48);
        ctx.curves.setAtCursor(drag.id, drag.id === 'octshift' ? clamp(Math.round(semis / 12), -4, 4) : Math.round(semis * (e.shiftKey ? 10 : 1)) / (e.shiftKey ? 10 : 1)); redraw();
      } else if (drag.kind === 'value') {
        const hz = hzFor(py);
        ctx.curves.setAtCursor(drag.id, drag.id === 'respace' ? Math.round(clamp(hz, 1, 1000)) : Math.round(clamp(hz - drag.base, -1000, 1000))); redraw();
      } else if (drag.kind === 'move') {
        const r = rowAt(data.source?.peaks, ctx.curves.cursor);
        if (r) ctx.curves.setAtCursor('mov' + (drag.k + 1), Math.round(clamp(hzFor(py) - r.f[drag.k], -8000, 8000))); redraw();
      }
    }

    return {
      mountSource(holder) {
        plot = el('canvas', {id: 'formantMap', class: 'canvas lane', style: 'height: clamp(280px, 48vh, 460px)', role: 'img',
          'aria-label': 'Spectrogram with CDP formant tracks F1 to F4, troughs and pitch'});
        viewSel = el('select', {id: 'formantView', 'aria-label': 'Formant map view', onchange: redraw},
          el('option', {value: 'source', text: 'Source'}), el('option', {value: 'result', text: 'Result'}), el('option', {value: 'both', text: 'Both (result dashed)'}));
        readout = el('output', {id: 'formantReadout'});
        status = el('div', {class: 'subtle', id: 'formantStatus', role: 'status'});
        const copy = el('button', {type: 'button', id: 'formantCopy', text: 'Copy measured track into the active lane', onclick: copyTrack});
        tools = el('div', {class: 'controls'}, copy);
        holder.append(el('h3', {text: 'Formant map'}), plot,
          el('div', {class: 'controls'}, el('label', {}, 'Show ', viewSel), readout), tools, status,
          el('p', {class: 'subtle', text: 'Coloured lines: formant peaks F1 (orange) to F4 (blue), from CDP (specfnu specfnu 21). Thin lines: the troughs between them. White: pitch (repitch getpitch 2). ' +
            'Click a formant: mode 1 -o, mode 2 centre (a trough sets -t), mode 6 formantlist. Drag: mode 8 a formant (movN), mode 9 draws the nearest formant\'s new path, modes 11–14 the violet line (octshift, transpos with Shift for 0.1 semitone, frqshift, respace), red lines locut / hicut, blue lines lopch / hipch. ' +
            'Modes 7, 17, 18, 23: violet lines are the pitch field; in 17 and 18 the dashed line is the nearest field pitch, a guide only (CDP smooths transitions unless -n).'}));
        new ResizeObserver(redraw).observe(plot);
        plot.onpointerdown = pointerDown; plot.onpointermove = pointerMove;
        plot.onpointerup = plot.onpointercancel = () => { drag = null; };
      },
      sourceLoaded() { data.result = null; viewSel.value = 'source'; analyseSource(); },
      // After a render: analyses the result and shows it over the source.
      rendered(d) {
        if (d?.out && ![7, 21, 22].includes(ctx.mode) && ctx.mode !== 20) {
          const ext = /^out\.pvx$/.test(d.outs?.[0]?.name || '') ? 'pvx' : 'ana';
          analyse('result', d.out, ext).then(() => { if (view() === 'source') { viewSel.value = 'both'; redraw(); } });
        }
      },
      update() {
        if (ctx.source && data.source && data.source.short !== !!ctx.state.short) analyseSource();
        redraw();
      }
    };
  };
})();
