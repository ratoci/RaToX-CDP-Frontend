// Texture editor · loaded only by the TEXTURE pages, after cdp-lib.js (as maquette.js for the mixfile pages).
// Design: docs/proposals/texture-design.md (approved 2026-12-21). Source: CDP8 dev/texture (texprepro.c, texture1-5.c).
//
// CDP.texture: the notedata file of every TEXTURE program.
//   write({pitches, lists}) -> text. Line 1: the assumed MIDI pitch of each input sound. Then each list as "#N" and N
//   lines "time instr pitch amp dur". The instrument number is inactive in CDP (manual: always 1); amp and dur are
//   read only for motifs and ornaments, so the page writes 0 0 elsewhere (the manual's own example).
//   parse(text) -> {pitches, lists: [[{t, instr, p, amp, dur}]]}
//   noteName(midi), parsePitch(word): names such as C4, Eb3, F#5, C4+50 (cents) and decimal MIDI numbers.
//
// CDP.modules.texture (interface module). opts: {line: true} for textures built on a written line (DECORATED).
//   The page's modes are CDP's five: 1 one harmonic field, 2 changing fields, 3 one harmonic set, 4 changing sets,
//   5 none. Parts:
//   - Geometry diagram (rule view): time across the output, pitch up. Harmony guide lines (a field in every octave),
//     the pitch band (minpich–maxpich, SIMPLE; drag its edges), event density (packing, scatter), the line repeated
//     every skiptime with the area where each decoration can fall (DECORATED; drag the handles on the first note to set
//     gppakhi and gpranghi), and the result's play cursor. The height is resizable.
//   - Tabs: Line (polyphonic note roll: time and pitch, chords, semitone / quarter-tone / free snap, time grid, keyboard,
//     MIDI file import, named items shared by all texture pages), Harmony (chords on a time strip, keyboard and typed
//     pitches), Sounds (assumed MIDI pitch of each sound in the bank).
//   The module supplies argument(tables) ('@module:texture' in argv: '/notedata.txt'), loadText (Data files panel),
//   problem(), save()/restore(), and the slot hooks of the source bank.
(() => {
  const {el, clamp, fmt, surface, cdpNumber, download} = CDP.util;
  const PATH = '/notedata.txt';

  // ------------------------------------------------------------ CDP.texture (notedata)
  const NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  function noteName(m) {
    const n = Math.round(m), c = Math.round((m - n) * 100);
    return NAMES[((n % 12) + 12) % 12] + (Math.floor(n / 12) - 1) + (c ? (c > 0 ? '+' : '−') + Math.abs(c) + '¢' : '');
  }
  const LETTER = {C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11};
  function parsePitch(word) {
    const w = String(word).trim().replace('♯', '#').replace('♭', 'b').replace('−', '-');
    if (/^[+-]?(\d+\.?\d*|\.\d+)$/.test(w)) return Number(w);
    const m = /^([A-Ga-g])(#|b|x|bb)?(-?\d+)([+-]\d+(\.\d+)?)?$/.exec(w);
    if (!m) return NaN;
    const acc = {'#': 1, b: -1, x: 2, bb: -2}[m[2]] || 0;
    return LETTER[m[1].toUpperCase()] + acc + 12 * (Number(m[3]) + 1) + (m[4] ? Number(m[4]) / 100 : 0);
  }
  const num = v => cdpNumber(Number(Number(v).toFixed(6)));
  function write({pitches, lists}) {
    let text = pitches.map(num).join(' ') + '\n';
    for (const list of lists) {
      text += '#' + list.length + '\n';
      for (const n of list) text += [num(n.t), n.instr ?? 1, num(n.p), num(n.amp ?? 0), num(n.dur ?? 0)].join(' ') + '\n';
    }
    return text;
  }
  function parse(text) {
    const rows = text.split(/\r?\n/).map(r => r.trim()).filter(r => r && !r.startsWith(';'));
    if (!rows.length) throw Error('the file is empty');
    const pitches = rows[0].split(/\s+/).map(Number);
    if (!pitches.length || pitches.some(v => !Number.isFinite(v))) throw Error('line 1 must hold one MIDI pitch per input sound');
    const lists = [];
    for (let i = 1; i < rows.length;) {
      const m = /^#\s*(\d+)$/.exec(rows[i]);
      if (!m) throw Error('expected “#N” before a note list, found “' + rows[i] + '”');
      const n = Number(m[1]), list = [];
      for (let k = 1; k <= n; k++) {
        const w = (rows[i + k] || '').split(/\s+/).map(Number);
        if (w.length < 5 || w.some(v => !Number.isFinite(v))) throw Error('note ' + k + ' of list ' + (lists.length + 1) + ' needs five numbers: time instr pitch amp dur');
        list.push({t: w[0], instr: w[1], p: w[2], amp: w[3], dur: w[4]});
      }
      lists.push(list); i += n + 1;
    }
    return {pitches, lists};
  }
  // A minimal Standard MIDI File reader: note-ons per track, in seconds (tempo changes applied).
  function readMidi(bytes) {
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), tag = p => String.fromCharCode(...bytes.subarray(p, p + 4));
    if (tag(0) !== 'MThd') throw Error('not a MIDI file');
    const ntracks = dv.getUint16(10), division = dv.getUint16(12);
    if (division & 0x8000) throw Error('SMPTE time in MIDI files is not supported');
    const tracks = [], tempos = [{tick: 0, us: 500000}];
    let p = 8 + dv.getUint32(4);
    for (let k = 0; k < ntracks && p + 8 <= bytes.length; k++) {
      if (tag(p) !== 'MTrk') break;
      const end = p + 8 + dv.getUint32(p + 4); let q = p + 8, tick = 0, status = 0, name = '';
      const notes = [];
      const vlq = () => { let v = 0, b; do { b = bytes[q++]; v = (v << 7) | (b & 127); } while (b & 128); return v; };
      while (q < end) {
        tick += vlq(); let b = bytes[q];
        if (b & 128) { status = b; q++; }
        if (status === 0xff) { const type = bytes[q++], len = vlq(); if (type === 0x51) tempos.push({tick, us: (bytes[q] << 16) | (bytes[q + 1] << 8) | bytes[q + 2]}); if (type === 3) name = new TextDecoder().decode(bytes.subarray(q, q + len)); q += len; continue; }
        if (status === 0xf0 || status === 0xf7) { q += vlq(); continue; }
        const hi = status >> 4, a = bytes[q++], two = hi !== 0xc && hi !== 0xd, v = two ? bytes[q++] : 0;
        if (hi === 0x9 && v > 0) notes.push({tick, p: a, vel: v});
      }
      tracks.push({name: name || 'Track ' + (k + 1), notes}); p = end;
    }
    tempos.sort((a, b) => a.tick - b.tick);
    const seconds = tick => { let s = 0, last = 0, us = 500000; for (const t of tempos) { if (t.tick > tick) break; s += (t.tick - last) * us / division / 1e6; last = t.tick; us = t.us; } return s + (tick - last) * us / division / 1e6; };
    return tracks.filter(t => t.notes.length).map(t => ({name: t.name, notes: t.notes.map(n => ({t: seconds(n.tick), p: n.p, vel: n.vel}))}));
  }
  CDP.texture = {write, parse, noteName, parsePitch, readMidi, path: PATH};

  // ------------------------------------------------------------ shared item library (all texture pages)
  // Named lines and chords, kept in the browser (localStorage) and exported as JSON. Owner decision 2026-12-21.
  const LIB_KEY = 'cdp.texture.library';
  const library = {
    all() { try { const v = JSON.parse(localStorage.getItem(LIB_KEY) || '[]'); return Array.isArray(v) ? v.filter(x => x && typeof x.name === 'string' && Array.isArray(x.notes)) : []; } catch { return []; } },
    put(item) { const all = this.all().filter(x => !(x.name === item.name && x.kind === item.kind)); all.push(item); all.sort((a, b) => a.name.localeCompare(b.name)); localStorage.setItem(LIB_KEY, JSON.stringify(all)); },
    drop(name, kind) { localStorage.setItem(LIB_KEY, JSON.stringify(this.all().filter(x => !(x.name === name && x.kind === kind)))); }
  };
  CDP.texture.library = library;

  // ------------------------------------------------------------ the interface module
  const MODE = m => ({field: m === 1 || m === 2, set: m === 3 || m === 4, changing: m === 2 || m === 4, none: m === 5});
  const validNotes = a => Array.isArray(a) && a.every(n => Number.isFinite(n?.t) && Number.isFinite(n?.p));
  let audioCtx = null;
  function tone(midi, dur = .45) {
    try {
      audioCtx = audioCtx || new AudioContext();
      const o = audioCtx.createOscillator(), g = audioCtx.createGain(), t = audioCtx.currentTime;
      o.type = 'triangle'; o.frequency.value = 440 * 2 ** ((midi - 69) / 12);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.2, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + dur);
      o.connect(g).connect(audioCtx.destination); o.start(t); o.stop(t + dur + .02);
    } catch { /* no audio output */ }
  }

  CDP.modules.texture = function (ctx, opts = {}) {
    const S = ctx.state, P = 'tx', q = id => document.getElementById(P + id), LINE = !!opts.line;
    // Editor state (saved in presets under "texture").
    let refs = [];   // assumed MIDI pitch of each bank slot
    let line = LINE ? [{t: 0, p: 60}, {t: .5, p: 64}, {t: 1, p: 67}, {t: 1.5, p: 72}] : [];
    let harmony = [{t: 0, notes: [60, 63, 67, 70]}];   // the manual's example field (C minor 7th)
    let snap = 'semitone', grid = .05, diagramH = 300, tab = LINE ? 'line' : 'harmony', chord = 0, sel = new Set(), playT = null;
    let undo = [];
    const mode = () => MODE(ctx.mode);
    const dur = () => ctx.duration || 10;
    const V = (id, t) => ctx.curves?.lane(id) ? ctx.curves.valueAt(id, t) : NaN;
    const has = id => !!ctx.curves?.lane(id);

    // ---- data
    const sortNotes = a => a.sort((x, y) => x.t - y.t || x.p - y.p);
    const chordsSorted = () => [...harmony].sort((a, b) => a.t - b.t);
    function activeChords() { const m = mode(); if (m.none) return []; const c = chordsSorted(); return m.changing ? c : c.slice(0, 1).map(x => ({...x, t: 0})); }
    function chordAt(t) { const c = activeChords(); let k = c[0]; for (const x of c) if (x.t <= t + 1e-9) k = x; return k; }
    function harmonyPitches(t, lo, hi) {
      const c = chordAt(t); if (!c) return [];
      if (!mode().field) return c.notes.filter(p => p >= lo && p <= hi);
      const out = []; for (const p of c.notes) for (let o = p - 12 * Math.ceil((p - lo) / 12); o <= hi; o += 12) if (o >= lo) out.push(o);
      return out.sort((a, b) => a - b);
    }
    const bankCount = () => Math.max(1, ctx.bank?.length || 0);
    function pitchesLine() { const n = bankCount(); while (refs.length < n) refs.push(60); return refs.slice(0, n); }
    function lists() {
      const out = [];
      if (LINE) out.push(sortNotes([...line]).map(n => ({t: n.t, p: n.p})));
      const c = activeChords();
      if (c.length) out.push(c.flatMap(x => [...x.notes].sort((a, b) => a - b).map(p => ({t: x.t, p}))));
      return out;
    }
    const text = () => write({pitches: pitchesLine(), lists: lists()});
    function remember() { undo.push(JSON.stringify({line, harmony, refs})); if (undo.length > 100) undo.shift(); }
    function changed() { ctx.markChanged(); ctx.update(); }

    // ---- parameter edits from the diagram (fixed value, or the nearest breakpoint)
    function setParam(id, t, v) {
      const p = ctx.curves?.lane(id); if (!p) return;
      const [lo, hi] = [p.lo, p.hi].map(x => typeof x === 'function' ? x(ctx.d, ctx.rate, 1, ctx.source) : x);
      v = clamp(v, lo, hi); if (p.def.integer) v = Math.round(v);
      if (!p.curve || !p.points.length) p.value = v;
      else { let best = p.points[0]; for (const n of p.points) if (Math.abs(n.t - t) < Math.abs(best.t - t)) best = n; best.v = v; }
      ctx.markChanged(); ctx.curves.sync();
    }

    // ---- geometry diagram
    let dview = null, ddrag = null, dhover = null;
    function pitchRange() {
      let lo = Infinity, hi = -Infinity; const T = dur();
      const take = v => { if (Number.isFinite(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v); } };
      if (has('minpich')) for (let i = 0; i <= 60; i++) { take(V('minpich', T * i / 60)); take(V('maxpich', T * i / 60)); }
      if (LINE) { const r = has('gpranghi') ? V('gpranghi', 0) : 7, span = mode().none ? r : r * 2; for (const n of line) { take(n.p - span); take(n.p + span); } }
      if (!mode().none && !Number.isFinite(lo)) for (const c of activeChords()) for (const p of c.notes) take(p);
      if (!Number.isFinite(lo)) { lo = 48; hi = 72; }
      const pad = Math.max(3, (hi - lo) * .15); lo = Math.floor(lo - pad); hi = Math.ceil(hi + pad); if (hi - lo < 12) { const m = (lo + hi) / 2; lo = Math.floor(m - 6); hi = Math.ceil(m + 6); }
      return [clamp(lo, 0, 126), clamp(hi, 1, 128)];
    }
    // Where each decoration can fall around a line note: time span (seconds) and pitch span (MIDI), as boxes.
    function decorBoxes(n, t) {
      const sizeHi = V('gpsizehi', t), pakHi = V('gppakhi', t) / 1000, sizeLo = V('gpsizelo', t), pakLo = V('gppaklo', t) / 1000;
      const far = Math.max(sizeHi, sizeLo) * Math.max(pakHi, pakLo), near = Math.min(sizeHi, sizeLo) * Math.min(pakHi, pakLo);
      let r = Math.max(V('gpranghi', t), V('gpranglo', t));
      if (!mode().none) {   // a count of harmony notes: measure it from the field or set around the note
        const hp = harmonyPitches(t, n.p - 60, n.p + 60); const below = hp.filter(p => p < n.p).reverse(), above = hp.filter(p => p >= n.p);
        const k = Math.round(r); r = Math.max(above[Math.min(above.length - 1, Math.ceil(k / 2))] ?? n.p, n.p) - Math.min(below[Math.min(below.length - 1, Math.floor(k / 2))] ?? n.p, n.p);
      }
      const c = Math.round(S.centring ?? 0), parts = [[0], [1], [2], [0, 1], [0, 2], [1, 2], [0, 1, 2]][c] || [0];
      const pitchSpans = parts.map(k => k === 0 ? [n.p - r / 2, n.p + r / 2] : k === 1 ? [n.p, n.p + r] : [n.p - r, n.p]);
      const v = Math.round(S.variant ?? 0), times = v === 1 ? [[t - far, t]] : v === 2 ? [[t, t + far]] : [[t - far, t], [t, t + far]];
      return {times, pitchSpans, near, far};
    }
    function drawDiagram() {
      const cv = q('diagram'), s = surface(cv); if (!s) return; const {ctx: c, w, h} = s;
      const T = dur(), [lo, hi] = pitchRange(), M = {l: 46, r: 10, t: 10, b: 28};
      const X = t => M.l + t / T * (w - M.l - M.r), Y = p => M.t + (hi - p) / (hi - lo) * (h - M.t - M.b);
      dview = {T, lo, hi, M, w, h, X, Y, tOf: x => clamp((x - M.l) / (w - M.l - M.r) * T, 0, T), pOf: y => hi - (y - M.t) / (h - M.t - M.b) * (hi - lo)};
      c.fillStyle = '#172e31'; c.fillRect(0, 0, w, h);
      c.font = '11px ui-monospace,monospace'; c.textAlign = 'right';
      for (let p = Math.ceil(lo); p <= hi; p++) {
        const y = Y(p), octave = p % 12 === 0;
        if (octave || hi - lo <= 36) { c.strokeStyle = octave ? '#33504f' : '#21393b'; c.beginPath(); c.moveTo(M.l, y); c.lineTo(w - M.r, y); c.stroke(); }
        if (octave) { c.fillStyle = '#8fa9a4'; c.fillText(noteName(p), M.l - 4, y + 4); }
      }
      c.textAlign = 'center'; c.fillStyle = '#8fa9a4';
      const step = [.1, .25, .5, 1, 2, 5, 10, 20, 30, 60, 120, 300].find(s => T / s <= 12) || 600;
      for (let t = 0; t <= T + 1e-9; t += step) { c.fillText(fmt(t, 2) + ' s', X(t), h - 8); c.strokeStyle = '#21393b'; c.beginPath(); c.moveTo(X(t), M.t); c.lineTo(X(t), h - M.b); c.stroke(); }
      c.save(); c.beginPath(); c.rect(M.l, M.t, w - M.l - M.r, h - M.t); c.clip();
      // harmony guide lines
      const ch = activeChords();
      ch.forEach((x, i) => {
        const t0 = x.t, t1 = i + 1 < ch.length ? ch[i + 1].t : T; if (t1 <= t0 && i + 1 < ch.length) return;
        for (const p of harmonyPitches(t0, lo, hi)) {
          const own = x.notes.some(n => Math.abs(n - p) < 1e-9);
          c.strokeStyle = own ? '#6fc3b2' : '#6fc3b255'; c.lineWidth = own ? 1.5 : 1;
          c.beginPath(); c.moveTo(X(Math.max(0, t0)), Y(p)); c.lineTo(X(Math.min(T, t1)), Y(p)); c.stroke();
        }
        c.lineWidth = 1; if (i) { c.strokeStyle = '#6fc3b2'; c.setLineDash([2, 3]); c.beginPath(); c.moveTo(X(t0), M.t); c.lineTo(X(t0), h - M.b); c.stroke(); c.setLineDash([]); }
      });
      if (has('minpich')) {   // SIMPLE: the pitch band and the density strip
        c.fillStyle = '#ffb17826'; c.beginPath();
        for (let i = 0; i <= 200; i++) { const t = T * i / 200; c.lineTo(X(t), Y(V('maxpich', t))); }
        for (let i = 200; i >= 0; i--) { const t = T * i / 200; c.lineTo(X(t), Y(V('minpich', t))); }
        c.fill();
        for (const id of ['minpich', 'maxpich']) {
          c.strokeStyle = dhover === id || ddrag?.id === id ? '#ffd2a8' : '#ffb178'; c.lineWidth = 2; c.beginPath();
          for (let i = 0; i <= 200; i++) { const t = T * i / 200; c.lineTo(X(t), Y(V(id, t))); } c.stroke(); c.lineWidth = 1;
        }
        // usable harmony pitches inside the band
        if (ch.length) for (let i = 0; i <= 120; i++) {
          const t = T * i / 120, a = V('minpich', t), b = V('maxpich', t);
          for (const p of harmonyPitches(t, Math.min(a, b), Math.max(a, b))) { c.fillStyle = '#d9fff6'; c.fillRect(X(t) - 1, Y(p) - 1, 2, 2); }
        }
        const y0 = h - M.b + 2; let t = 0, k = 0;
        while (t < T && k < 4000) {
          const pack = Math.max(V('packing', t), 1e-3), sc = Math.min(V('scatter', t), 10) * pack;
          c.fillStyle = '#ffb17855'; c.fillRect(X(Math.max(0, t - sc)), y0, X(t) - X(Math.max(0, t - sc)), 5);
          c.fillStyle = '#ffb178'; c.fillRect(X(t), y0 - 1, 1, 7); t += pack; k++;
        }
      }
      if (LINE) {   // DECORATED: the line, repeated every skiptime, and the area of each decoration
        const skip = Math.max(Number(S.skip) || 0, 1e-3), notes = sortNotes([...line]), discard = !!S.discard;
        const last = notes.length ? notes.at(-1).t : 0;
        for (let r = 0, base = 0; base <= T && r < 500 && notes.length; r++, base = r * skip) {
          const alpha = r ? .45 : 1;
          notes.forEach((n, i) => {
            const t = base + n.t; if (t > T) return;
            const b = decorBoxes(n, t);
            for (const [ta, tb] of b.times) for (const [pa, pb] of b.pitchSpans) {
              c.fillStyle = 'rgba(160,140,255,' + (.18 * alpha) + ')'; c.fillRect(X(ta), Y(pb), X(tb) - X(ta), Y(pa) - Y(pb));
              c.strokeStyle = 'rgba(190,175,255,' + (.6 * alpha) + ')'; c.strokeRect(X(ta), Y(pb), X(tb) - X(ta), Y(pa) - Y(pb));
            }
            const nx = i + 1 < notes.length ? base + notes[i + 1].t : base + Math.max(skip, last + .25);
            c.strokeStyle = 'rgba(255,255,255,' + (.35 * alpha) + ')'; c.beginPath(); c.moveTo(X(t), Y(n.p)); c.lineTo(X(Math.min(nx, T)), Y(n.p)); c.stroke();
            c.beginPath(); c.arc(X(t), Y(n.p), 4, 0, 2 * Math.PI);
            if (discard) { c.strokeStyle = 'rgba(255,255,255,' + alpha + ')'; c.stroke(); } else { c.fillStyle = 'rgba(255,255,255,' + alpha + ')'; c.fill(); }
          });
          if (r) { c.strokeStyle = '#ffffff33'; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(X(base), M.t); c.lineTo(X(base), h - M.b); c.stroke(); c.setLineDash([]); }
        }
        // handles on the first note's decoration: right/left edge = gppakhi, top = gpranghi
        if (notes.length) for (const hd of handles()) { c.fillStyle = dhover === hd.id || ddrag?.id === hd.id ? '#ffffff' : '#c8bcff'; c.fillRect(hd.x - 4, hd.y - 4, 8, 8); }
      }
      c.restore();
      if (playT !== null) { c.strokeStyle = '#ffffff'; c.beginPath(); c.moveTo(X(playT), M.t); c.lineTo(X(playT), h - M.b); c.stroke(); }
    }
    function handles() {
      if (!LINE || !dview || !line.length || !has('gppakhi')) return [];
      const n = sortNotes([...line])[0], b = decorBoxes(n, n.t), {X, Y} = dview, out = [];
      const v = Math.round(S.variant ?? 0), edge = v === 1 ? b.times[0][0] : b.times.at(-1)[1];
      const top = Math.max(...b.pitchSpans.map(s => s[1]));
      out.push({id: 'gppakhi', x: X(edge), y: Y(n.p), n, before: v === 1});
      out.push({id: 'gpranghi', x: X(n.t), y: Y(top), n});
      return out;
    }
    function diagramHit(x, y) {
      if (!dview) return null;
      for (const hd of handles()) if (Math.abs(x - hd.x) < 8 && Math.abs(y - hd.y) < 8) return hd.id;
      if (has('minpich')) { const t = dview.tOf(x); for (const id of ['maxpich', 'minpich']) if (Math.abs(dview.Y(V(id, t)) - y) < 6) return id; }
      return null;
    }
    function wireDiagram(cv) {
      const at = e => { const r = cv.getBoundingClientRect(); return {x: e.clientX - r.left, y: e.clientY - r.top}; };
      cv.onpointerdown = e => {
        const {x, y} = at(e), id = diagramHit(x, y); if (!id) return;
        ddrag = {id}; cv.setPointerCapture(e.pointerId); e.preventDefault();
      };
      cv.onpointermove = e => {
        const {x, y} = at(e);
        if (!ddrag) { const id = diagramHit(x, y); if (id !== dhover) { dhover = id; cv.style.cursor = id ? (id === 'gppakhi' ? 'ew-resize' : 'ns-resize') : ''; drawDiagram(); } readout(x, y); return; }
        const t = dview.tOf(x), p = dview.pOf(y), snapP = v => e.shiftKey ? v : Math.round(v);
        if (ddrag.id === 'minpich' || ddrag.id === 'maxpich') setParam(ddrag.id, t, snapP(p));
        else if (ddrag.id === 'gppakhi') {
          const n = sortNotes([...line])[0], size = Math.max(1, V('gpsizehi', n.t)), span = Math.abs(t - n.t) * 1000;
          setParam('gppakhi', n.t, Math.max(V('gppaklo', n.t), span / size));
        } else if (ddrag.id === 'gpranghi') {
          const n = sortNotes([...line])[0], c = Math.round(S.centring ?? 0), d = Math.max(0, p - n.p), r = c === 0 || c === 3 || c === 4 || c === 6 ? d * 2 : d;
          if (mode().none) setParam('gpranghi', n.t, Math.max(V('gpranglo', n.t), Math.round(r)));
          else { const hp = harmonyPitches(n.t, n.p, n.p + d + 1e-6).length; setParam('gpranghi', n.t, Math.max(V('gpranglo', n.t), c === 0 ? hp * 2 : hp)); }
        }
        readout(x, y);
      };
      cv.onlostpointercapture = () => { ddrag = null; drawDiagram(); };
      cv.onpointerleave = () => { if (!ddrag) { dhover = null; q('dread').textContent = ''; drawDiagram(); } };
    }
    function readout(x, y) {
      if (!dview) return; const t = dview.tOf(x), p = dview.pOf(y);
      let s = fmt(t, 3) + ' s · ' + noteName(Math.round(p * 2) / 2) + ' (MIDI ' + fmt(p, 1) + ')';
      if (has('minpich')) s += ' · band ' + fmt(V('minpich', t), 2) + '–' + fmt(V('maxpich', t), 2) + ' · packing ' + fmt(V('packing', t), 3) + ' s';
      if (LINE && has('gppakhi')) s += ' · decoration: ' + fmt(V('gpsizelo', t), 0) + '–' + fmt(V('gpsizehi', t), 0) + ' events, ' + fmt(V('gppaklo', t), 1) + '–' + fmt(V('gppakhi', t), 1) + ' ms apart';
      const hd = dhover || ddrag?.id; if (hd) s += ' · drag: ' + {minpich: 'minpich', maxpich: 'maxpich', gppakhi: 'gppakhi (longest gap in a decoration)', gpranghi: 'gpranghi (widest decoration)'}[hd];
      q('dread').textContent = s;
    }

    // ---- line roll (DECORATED)
    let rview = null, rdrag = null, rhover = null;
    const pitchSnap = p => snap === 'semitone' ? Math.round(p) : snap === 'quarter' ? Math.round(p * 2) / 2 : Math.round(p * 100) / 100;
    const timeSnap = t => grid ? Math.round(t / grid) * grid : Math.round(t * 1000) / 1000;
    function rollRange() {
      let lo = Infinity, hi = -Infinity; for (const n of line) { lo = Math.min(lo, n.p); hi = Math.max(hi, n.p); }
      if (!Number.isFinite(lo)) { lo = 55; hi = 72; }
      lo = Math.floor(lo - 5); hi = Math.ceil(hi + 5); if (hi - lo < 24) { const m = Math.round((lo + hi) / 2); lo = m - 12; hi = m + 12; }
      const last = line.reduce((a, n) => Math.max(a, n.t), 0), T = Math.max(Number(S.skip) || 1, last + .5) * 1.1;
      return {lo: clamp(lo, 0, 104), hi: clamp(hi, 24, 128), T};
    }
    function drawRoll() {
      const cv = q('roll'); if (!cv || q('tabline').hidden) return; const s = surface(cv); if (!s) return; const {ctx: c, w, h} = s;
      const {lo, hi, T} = rollRange(), K = 40, M = {t: 6, b: 22, r: 8};
      const X = t => K + t / T * (w - K - M.r), Y = p => M.t + (hi - p) / (hi - lo) * (h - M.t - M.b), rowH = (h - M.t - M.b) / (hi - lo);
      rview = {lo, hi, T, K, M, X, Y, tOf: x => (x - K) / (w - K - M.r) * T, pOf: y => hi - (y - M.t) / (h - M.t - M.b) * (hi - lo)};
      c.fillStyle = '#172e31'; c.fillRect(0, 0, w, h);
      const hp = new Set(harmonyPitches(0, lo, hi).map(p => Math.round(p * 100)));
      for (let p = Math.ceil(lo); p < hi; p++) {
        const black = [1, 3, 6, 8, 10].includes(((p % 12) + 12) % 12), y = Y(p + .5);
        c.fillStyle = hp.has(p * 100) ? '#2c5a52' : black ? '#1c3436' : '#203b3d'; c.fillRect(K, y, w - K - M.r, rowH);
        c.fillStyle = black ? '#26302f' : '#d8e2df'; c.fillRect(0, y + .5, K - 2, rowH - 1);
        if (p % 12 === 0) { c.fillStyle = '#26302f'; c.font = '10px system-ui'; c.textAlign = 'left'; c.fillText(noteName(p), 3, y + rowH - 2); }
      }
      c.font = '11px ui-monospace,monospace'; c.textAlign = 'center'; c.fillStyle = '#8fa9a4';
      const step = [.05, .1, .25, .5, 1, 2, 5, 10].find(s => T / s <= 14) || 20;
      for (let t = 0; t <= T + 1e-9; t += step) { c.strokeStyle = '#2b4547'; c.beginPath(); c.moveTo(X(t), M.t); c.lineTo(X(t), h - M.b); c.stroke(); c.fillText(fmt(t, 2), X(t), h - 6); }
      const skip = Number(S.skip) || 0;
      if (skip > 0 && skip <= T) { c.strokeStyle = '#ffb178'; c.setLineDash([5, 4]); c.beginPath(); c.moveTo(X(skip), M.t); c.lineTo(X(skip), h - M.b); c.stroke(); c.setLineDash([]); c.fillStyle = '#ffb178'; c.textAlign = 'left'; c.fillText('repeat (skiptime)', X(skip) + 4, M.t + 12); }
      const notes = sortNotes([...line]), times = [...new Set(notes.map(n => n.t))];
      // the decorated note of each chord: the first listed (the page lists chord notes from low to high), the top (-h) or all (-e)
      const decorated = n => { if (S.everyNote) return true; const group = notes.filter(m => m.t === n.t); return S.topNote ? n === group.at(-1) : n === group[0]; };
      for (const n of notes) {
        const k = times.indexOf(n.t), nx = k + 1 < times.length ? times[k + 1] : Math.max(skip, n.t + .25);
        const x = X(n.t), y = Y(n.p), on = sel.has(n);
        c.fillStyle = on ? '#ffd2a8' : '#a4c7c0'; c.fillRect(x, y - rowH * .3, Math.max(2, X(nx) - x - 2), rowH * .6);
        c.beginPath(); c.arc(x, y, 5, 0, 2 * Math.PI); c.fillStyle = on ? '#ffb178' : '#ffffff'; c.fill();
        if (decorated(n)) { c.strokeStyle = '#c8bcff'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 8, 0, 2 * Math.PI); c.stroke(); c.lineWidth = 1; }
        const cents = Math.round((n.p - Math.round(n.p)) * 100);
        if (cents) { c.fillStyle = '#ffd2a8'; c.textAlign = 'left'; c.fillText((cents > 0 ? '+' : '−') + Math.abs(cents) + '¢', x + 9, y - 6); }
      }
    }
    function rollHit(x, y) { if (!rview) return null; let best = null, bd = 9; for (const n of line) { const d = Math.hypot(rview.X(n.t) - x, rview.Y(n.p) - y); if (d < bd) { bd = d; best = n; } } return best; }
    function wireRoll(cv) {
      const at = e => { const r = cv.getBoundingClientRect(); return {x: e.clientX - r.left, y: e.clientY - r.top}; };
      cv.tabIndex = 0;
      cv.onpointerdown = e => {
        if (!rview) return; const {x, y} = at(e); cv.focus();
        if (x < rview.K) { tone(Math.round(rview.pOf(y))); return; }   // the keyboard
        let n = rollHit(x, y);
        if (n && (e.altKey || e.button === 2)) { remember(); line = line.filter(m => m !== n); sel.delete(n); changed(); return; }
        if (!n) {
          remember();
          let t = clamp(timeSnap(rview.tOf(x)), 0, 3600);
          if (e.shiftKey && line.length) t = line.reduce((a, m) => Math.abs(m.t - rview.tOf(x)) < Math.abs(a - rview.tOf(x)) ? m.t : a, line[0].t);   // add to the nearest chord
          n = {t, p: clamp(pitchSnap(rview.pOf(y)), 1, 127)}; line.push(n); sel = new Set([n]); tone(n.p);
        } else { remember(); if (e.shiftKey) { sel.has(n) ? sel.delete(n) : sel.add(n); } else if (!sel.has(n)) sel = new Set([n]); tone(n.p); }
        rdrag = {x, y, start: [...sel].map(m => ({m, t: m.t, p: m.p}))}; cv.setPointerCapture(e.pointerId); changed(); showSel();
      };
      cv.onpointermove = e => {
        const {x, y} = at(e);
        if (!rdrag) { const n = rollHit(x, y); cv.style.cursor = x < (rview?.K || 0) ? 'pointer' : n ? 'move' : 'crosshair'; if (rview) q('rread').textContent = fmt(rview.tOf(x), 3) + ' s · ' + noteName(rview.pOf(y)) + (n ? ' · note ' + noteName(n.p) + ' at ' + fmt(n.t, 3) + ' s' : ''); return; }
        const dt = rview.tOf(x) - rview.tOf(rdrag.x), dp = rview.pOf(y) - rview.pOf(rdrag.y);
        for (const s of rdrag.start) { s.m.t = clamp(timeSnap(s.t + dt), 0, 3600); s.m.p = clamp(pitchSnap(s.p + dp), 1, 127); }
        changed(); showSel();
      };
      cv.onlostpointercapture = () => { rdrag = null; };
      cv.oncontextmenu = e => e.preventDefault();
      cv.onkeydown = e => {
        if ((e.key === 'Delete' || e.key === 'Backspace') && sel.size) { e.preventDefault(); remember(); line = line.filter(m => !sel.has(m)); sel.clear(); changed(); showSel(); }
        if ((e.key === 'z' || e.key === 'Z') && (e.metaKey || e.ctrlKey)) { e.preventDefault(); undoStep(); }
        if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { if (!sel.size) return; e.preventDefault(); remember(); const d = (e.key === 'ArrowUp' ? 1 : -1) * (e.shiftKey ? 12 : snap === 'quarter' ? .5 : 1); for (const m of sel) m.p = clamp(m.p + d, 1, 127); changed(); showSel(); }
      };
    }
    function undoStep() { const u = undo.pop(); if (!u) return; const o = JSON.parse(u); line = o.line; harmony = o.harmony; refs = o.refs; sel.clear(); changed(); showSel(); showChord(); showSounds(); }
    function showSel() {
      if (!q('selT')) return; const one = sel.size === 1 ? [...sel][0] : null;
      for (const id of ['selT', 'selP', 'selDel']) q(id).disabled = !sel.size;
      q('selT').disabled = !one; q('selP').disabled = !one;
      if (one && document.activeElement !== q('selT')) q('selT').value = fmt(one.t, 6);
      if (one && document.activeElement !== q('selP')) q('selP').value = noteName(one.p);
      if (!one) { q('selT').value = ''; q('selP').value = sel.size ? sel.size + ' notes' : ''; }
      q('lineInfo').textContent = line.length + ' note' + (line.length === 1 ? '' : 's') + ' in the line, ' + new Set(line.map(n => n.t)).size + ' time' + (new Set(line.map(n => n.t)).size === 1 ? '' : 's');
    }

    // ---- harmony: chords on a time strip, keyboard and typed pitches
    let kview = null;
    function drawChords() {
      const cv = q('chords'); if (!cv || q('tabharmony').hidden) return; const s = surface(cv); if (!s) return; const {ctx: c, w, h} = s, T = dur();
      c.fillStyle = '#172e31'; c.fillRect(0, 0, w, h); const m = mode();
      const X = t => 8 + t / T * (w - 16);
      c.font = '11px ui-monospace,monospace';
      chordsSorted().forEach(x => {
        const i = harmony.indexOf(x), on = i === chord, live = m.changing || x === chordsSorted()[0];
        c.fillStyle = on ? '#ffb178' : live ? '#6fc3b2' : '#4f6e70'; c.fillRect(X(x.t) - 3, 4, 6, h - 8);
        c.fillStyle = on ? '#ffd2a8' : '#a4c7c0'; c.textAlign = 'left'; c.fillText(x.notes.length ? x.notes.map(noteName).join(' ') : '(empty)', X(x.t) + 6, 16);
      });
      cv.dataset.T = T;
    }
    function drawKeys() {
      const cv = q('keys'); if (!cv || q('tabharmony').hidden) return; const s = surface(cv); if (!s) return; const {ctx: c, w, h} = s;
      const lo = 24, hi = 108, cur = harmony[chord] || {notes: []}, m = mode();
      const whites = []; for (let p = lo; p <= hi; p++) if (![1, 3, 6, 8, 10].includes(p % 12)) whites.push(p);
      const kw = w / whites.length, xs = {};
      whites.forEach((p, i) => { xs[p] = {x: i * kw, w: kw, black: false}; });
      for (let p = lo; p <= hi; p++) if (!xs[p]) xs[p] = {x: xs[p - 1].x + kw * .65, w: kw * .7, black: true};
      kview = {xs, lo, hi, h};
      const on = p => cur.notes.some(n => Math.round(n) === p), ghost = p => m.field && cur.notes.some(n => ((Math.round(n) - p) % 12 + 12) % 12 === 0);
      for (const black of [false, true]) for (let p = lo; p <= hi; p++) {
        const k = xs[p]; if (k.black !== black) continue; const kh = black ? h * .6 : h;
        c.fillStyle = on(p) ? '#ffb178' : ghost(p) ? (black ? '#7a5a40' : '#f3d9c2') : black ? '#26302f' : '#e8eeec'; c.fillRect(k.x + .5, 0, k.w - 1, kh);
        c.strokeStyle = '#172e31'; c.strokeRect(k.x + .5, 0, k.w - 1, kh);
        if (p % 12 === 0) { c.fillStyle = '#26302f'; c.font = '10px system-ui'; c.textAlign = 'center'; c.fillText(noteName(p), k.x + k.w / 2, h - 4); }
      }
    }
    function keyAt(x, y) { if (!kview) return null; let best = null; for (const black of [true, false]) for (let p = kview.lo; p <= kview.hi; p++) { const k = kview.xs[p]; if (k.black === black && x >= k.x && x < k.x + k.w && (!black || y < kview.h * .6)) return p; } return best; }
    function showChord() {
      if (!q('chordT')) return; const m = mode();
      if (!m.changing) chord = Math.max(0, harmony.indexOf(chordsSorted()[0]));
      const cur = harmony[chord];
      q('harmonyNone').hidden = !m.none; q('harmonyBox').hidden = m.none;
      q('harmonyKind').textContent = m.field ? 'Harmonic field: the chosen pitches in every octave (faded keys).' : 'Harmonic set: only the chosen pitches.';
      q('chordStrip').hidden = !m.changing;
      q('chordT').disabled = !cur || !m.changing; q('chordDel').disabled = harmony.length < 2 || !m.changing;
      if (cur && document.activeElement !== q('chordT')) q('chordT').value = fmt(cur.t, 6);
      if (cur && document.activeElement !== q('chordText')) q('chordText').value = cur.notes.map(noteName).join(' ');
      drawChords(); drawKeys();
    }

    // ---- sounds: the assumed pitch of each bank slot
    function showSounds() {
      const box = q('sounds'); if (!box) return; pitchesLine();
      const bank = ctx.bank || [];
      box.replaceChildren(...(bank.length ? bank : [{name: '(load sounds with the file button above)'}]).map((f, i) => {
        const inp = el('input', {type: 'text', size: 9, value: noteName(refs[i] ?? 60), 'aria-label': 'Assumed pitch of sound ' + (i + 1)});
        const midi = el('span', {class: 'mono subtle', text: ' MIDI ' + fmt(refs[i] ?? 60, 2)});
        inp.onchange = () => { const v = parsePitch(inp.value); if (!(v >= 0 && v <= 127)) { inp.value = noteName(refs[i]); return; } remember(); refs[i] = v; midi.textContent = ' MIDI ' + fmt(v, 2); inp.value = noteName(v); changed(); };
        const play = el('button', {text: '♪', title: 'Play the reference pitch'}); play.onclick = () => tone(refs[i] ?? 60, .8);
        return el('div', {class: 'controls'}, el('span', {class: 'mono', text: (i + 1) + ' · ' + f.name}), el('label', {}, 'assumed pitch ', inp), midi, play);
      }));
    }

    // ---- named items (shared by the texture pages) and MIDI import
    function libraryUI() {
      const sel2 = q('libList'), kind = tab === 'harmony' ? 'chords' : 'line', items = library.all().filter(x => x.kind === kind);
      sel2.replaceChildren(new Option(items.length ? 'Load a saved ' + (kind === 'line' ? 'line' : 'harmony') + '…' : 'No saved ' + (kind === 'line' ? 'lines' : 'harmonies') + ' yet', ''), ...items.map(x => new Option(x.name + ' · ' + (x.page || ''), x.name)));
    }
    function saveItem() {
      const name = q('libName').value.trim(); if (!name) { q('libMsg').textContent = 'Give the item a name.'; return; }
      const kind = tab === 'harmony' ? 'chords' : 'line';
      library.put({name, kind, page: ctx.key, notes: kind === 'line' ? sortNotes([...line]).map(n => ({t: n.t, p: n.p})) : chordsSorted().map(c => ({t: c.t, notes: [...c.notes]}))});
      q('libMsg').textContent = 'Saved “' + name + '” in this browser, for every texture page.'; libraryUI();
    }
    function loadItem(name) {
      const kind = tab === 'harmony' ? 'chords' : 'line', it = library.all().find(x => x.name === name && x.kind === kind); if (!it) return;
      remember();
      if (kind === 'line') { line = it.notes.filter(n => Number.isFinite(n.t) && Number.isFinite(n.p)).map(n => ({t: n.t, p: n.p})); sel.clear(); }
      else { harmony = it.notes.map(c => ({t: c.t, notes: [...c.notes]})); chord = 0; }
      q('libMsg').textContent = 'Loaded “' + name + '”.'; changed(); showSel(); showChord();
    }
    let midiTracks = [];
    async function importMidi(file) {
      try {
        midiTracks = readMidi(new Uint8Array(await file.arrayBuffer()));
        if (!midiTracks.length) throw Error('the file has no notes');
        q('midiTrack').replaceChildren(...midiTracks.map((t, i) => new Option(t.name + ' · ' + t.notes.length + ' notes', i))); q('midiBox').hidden = false;
        q('libMsg').textContent = 'MIDI file read: choose a track and “Use track”.';
      } catch (err) { q('libMsg').textContent = 'MIDI import: ' + err.message; }
    }
    function useTrack() {
      const tr = midiTracks[Number(q('midiTrack').value)]; if (!tr) return; remember();
      const t0 = Math.min(...tr.notes.map(n => n.t));
      if (tab === 'harmony') {   // each distinct onset becomes a chord
        const by = new Map(); for (const n of tr.notes) { const t = Math.round((n.t - t0) * 1000) / 1000; by.set(t, [...(by.get(t) || []), n.p]); }
        harmony = [...by].map(([t, notes]) => ({t, notes: [...new Set(notes)].sort((a, b) => a - b)})); chord = 0;
      } else { line = tr.notes.map(n => ({t: Math.round((n.t - t0) * 1000) / 1000, p: n.p})); sel.clear(); }
      q('libMsg').textContent = 'Track “' + tr.name + '” loaded (' + tr.notes.length + ' notes, first onset moved to 0 s).'; changed(); showSel(); showChord();
    }

    function setTab(t) {
      tab = t; for (const k of ['line', 'harmony', 'sounds']) { if (q('tab' + k)) q('tab' + k).hidden = k !== t; if (q('btn' + k)) q('btn' + k).classList.toggle('active', k === t); }
      q('libBox').hidden = t === 'sounds'; libraryUI(); redraw();
    }
    function redraw() { drawDiagram(); drawRoll(); drawChords(); drawKeys(); }

    function mount(holder) {
      const tabs = (LINE ? '<button id="' + P + 'btnline">Line</button>' : '') + '<button id="' + P + 'btnharmony">Harmony</button><button id="' + P + 'btnsounds">Sounds</button>';
      holder.append(el('style', {text: '.texture .txtabs button.active{background:#ffb178;color:#172e31}.texture #txdiagram{width:100%}.texture #txroll{height:280px;width:100%}.texture #txchords{height:44px;width:100%;cursor:pointer}.texture #txkeys{height:90px;width:100%;cursor:pointer}.texture .txgrip{height:8px;cursor:ns-resize;background:#2b4547;border-radius:4px;margin:2px 0 8px}'}),
        el('div', {class: 'filterbank texture', html:
          '<h3>Geometry</h3><p class="subtle">' + (LINE ? 'The line (white) repeats every skiptime; the violet boxes show where each decoration can fall: before or after its note, within the decoration’s pitch range. Drag the two small squares on the first note to set the longest gap (gppakhi) and the widest range (gpranghi).' : 'Events fall between minpich and maxpich (orange band; drag its edges, Shift: no semitone snap), on the harmony’s pitches when a mode uses one (bright dots). The ticks below show the average onset gap (packing) and how far scatter can pull each onset earlier.') + ' Teal lines: the harmonic field or set. This is a diagram of the rules, not of the random events.</p>' +
          '<canvas id="' + P + 'diagram" class="canvas" aria-label="Texture geometry: time across, pitch up"></canvas><div class="txgrip" id="' + P + 'grip" title="Drag to resize the diagram; double-click for the default height"></div>' +
          '<div class="mono readout" id="' + P + 'dread" role="status"></div>' +
          '<div class="controls txtabs">' + tabs + '</div>' +
          (LINE ? '<div id="' + P + 'tabline"><p class="subtle">The line to decorate (CDP reads only its times and pitches). Click to add a note, drag to move (Shift-click: add to the nearest chord, or add to the selection), Option-click or Delete to remove, ↑↓ to transpose (Shift: octave), ⌘Z to undo. Click a key to hear it. A ring marks the note CDP decorates in each chord. Highlighted rows: the harmony at 0 s.</p>' +
            '<div class="controls"><label>Pitch snap <select id="' + P + 'snap"><option value="semitone">Semitone</option><option value="quarter">Quarter tone</option><option value="free">Off (cents)</option></select></label>' +
            '<label>Time grid <select id="' + P + 'grid"><option value="0">Off</option><option value="0.01">10 ms</option><option value="0.05">50 ms</option><option value="0.1">100 ms</option><option value="0.25">250 ms</option><option value="0.5">500 ms</option></select></label>' +
            '<label>Time (s) <input id="' + P + 'selT" type="number" step="any" min="0" style="width:7em"></label><label>Pitch <input id="' + P + 'selP" type="text" size="8" title="C4, Eb3, F#5, C4+50 or a MIDI number"></label><button id="' + P + 'selDel">Delete</button><button id="' + P + 'clear">Clear line</button><span class="subtle" id="' + P + 'lineInfo"></span></div>' +
            '<canvas id="' + P + 'roll" class="canvas" aria-label="Line roll: time across, pitch up"></canvas><div class="mono readout" id="' + P + 'rread"></div></div>' : '') +
          '<div id="' + P + 'tabharmony"><p class="subtle" id="' + P + 'harmonyNone">Mode 5 uses no harmony. Choose mode 1–4 to place events on a harmonic field or set.</p><div id="' + P + 'harmonyBox">' +
            '<p class="subtle" id="' + P + 'harmonyKind"></p>' +
            '<div id="' + P + 'chordStrip"><p class="subtle">Changing harmony: each chord holds from its time to the next one. Click a chord to edit it, drag it to move it in time (time grid of the Line tab), double-click an empty place to add a chord there (a copy of the chord in force).</p><canvas id="' + P + 'chords" class="canvas" aria-label="Chords over time"></canvas>' +
            '<div class="controls"><label>Chord time (s) <input id="' + P + 'chordT" type="number" step="any" min="0" style="width:7em"></label><button id="' + P + 'chordAdd">Add chord (copy) after the last</button><button id="' + P + 'chordDel">Delete chord</button></div></div>' +
            '<canvas id="' + P + 'keys" class="canvas" aria-label="Keyboard: click to toggle a pitch"></canvas>' +
            '<div class="controls"><label>Pitches <input id="' + P + 'chordText" type="text" size="44" title="Names or MIDI numbers: C4 Eb4 G4 Bb4, 60 63.5 67, C4+50"></label><button id="' + P + 'chordClear">Clear chord</button><span class="subtle">Click keys to toggle; type names or MIDI numbers for quarter tones and cents.</span></div></div></div>' +
          '<div id="' + P + 'tabsounds"><p class="subtle">CDP plays each sound transposed from its assumed pitch to the event’s pitch (line 1 of the notedata file). Load and order the sounds with the file controls at the top of the page.</p><div id="' + P + 'sounds"></div></div>' +
          '<div id="' + P + 'libBox"><div class="controls"><label>Name <input id="' + P + 'libName" type="text" size="18"></label><button id="' + P + 'libSave">Save in the library</button><select id="' + P + 'libList" aria-label="Saved items"></select><button id="' + P + 'libDrop">Remove from the library</button>' +
            '<label>Import MIDI file <input id="' + P + 'midi" type="file" accept=".mid,.midi,audio/midi"></label><span id="' + P + 'midiBox" hidden><select id="' + P + 'midiTrack"></select><button id="' + P + 'midiUse">Use track</button></span></div><div class="subtle" id="' + P + 'libMsg" role="status"></div></div>'}));
      if (LINE) q('btnline').onclick = () => setTab('line');
      q('btnharmony').onclick = () => setTab('harmony'); q('btnsounds').onclick = () => setTab('sounds');
      wireDiagram(q('diagram'));
      q('diagram').style.height = diagramH + 'px';
      { const g = q('grip'); let y0 = 0, h0 = 0;
        g.onpointerdown = e => { y0 = e.clientY; h0 = diagramH; g.setPointerCapture(e.pointerId); };
        g.onpointermove = e => { if (!g.hasPointerCapture(e.pointerId)) return; diagramH = clamp(h0 + e.clientY - y0, 160, 1000); q('diagram').style.height = diagramH + 'px'; drawDiagram(); };
        g.ondblclick = () => { diagramH = 300; q('diagram').style.height = '300px'; drawDiagram(); }; }
      if (LINE) {
        wireRoll(q('roll'));
        q('snap').value = snap; q('grid').value = String(grid);
        q('snap').onchange = e => { snap = e.target.value; }; q('grid').onchange = e => { grid = Number(e.target.value); };
        q('selT').onchange = () => { const n = [...sel][0], v = q('selT').valueAsNumber; if (!n || !(v >= 0)) return; remember(); n.t = v; changed(); };
        q('selP').onchange = () => { const n = [...sel][0], v = parsePitch(q('selP').value); if (!n || !(v >= 1 && v <= 127)) { showSel(); return; } remember(); n.p = v; changed(); showSel(); };
        q('selDel').onclick = () => { remember(); line = line.filter(m => !sel.has(m)); sel.clear(); changed(); showSel(); };
        q('clear').onclick = () => { remember(); line = []; sel.clear(); changed(); showSel(); };
      }
      { // chord strip: click selects, drag moves a chord in time, double-click on an empty place adds one
        const cv = q('chords'), tAt = e => { const r = cv.getBoundingClientRect(); return clamp((e.clientX - r.left - 8) / (r.width - 16) * dur(), 0, dur()); };
        const near = e => { const r = cv.getBoundingClientRect(), px = (r.width - 16) / dur(); let best = -1, d = 10; harmony.forEach((c, i) => { const dd = Math.abs(c.t - tAt(e)) * px; if (dd <= d) { d = dd; best = i; } }); return best; };
        let drag = null;
        cv.onpointerdown = e => {
          const i = near(e); if (i < 0) return; chord = i; showChord();
          drag = {i, moved: false}; cv.setPointerCapture(e.pointerId);
        };
        cv.onpointermove = e => {
          if (!drag) { cv.style.cursor = near(e) >= 0 ? 'ew-resize' : 'copy'; return; }
          if (!drag.moved) { remember(); drag.moved = true; }
          harmony[drag.i].t = timeSnap(tAt(e)); changed(); showChord();
        };
        cv.onpointerup = cv.onpointercancel = () => { drag = null; };
        cv.ondblclick = e => {
          if (near(e) >= 0) return; const t = timeSnap(tAt(e));
          const before = chordsSorted().filter(c => c.t <= t).at(-1) || chordsSorted()[0];
          remember(); harmony.push({t, notes: [...(before?.notes || [])]}); chord = harmony.length - 1; changed(); showChord();
        };
      }
      q('chordT').onchange = () => { const v = q('chordT').valueAsNumber; if (!(v >= 0)) return showChord(); remember(); harmony[chord].t = v; changed(); showChord(); };
      q('chordAdd').onclick = () => { remember(); const last = chordsSorted().at(-1); harmony.push({t: Math.min(dur(), (last?.t || 0) + Math.max(1, dur() / 8)), notes: [...(harmony[chord]?.notes || [])]}); chord = harmony.length - 1; changed(); showChord(); };
      q('chordClear').onclick = () => { const cur = harmony[chord]; if (!cur || !cur.notes.length) return; remember(); cur.notes = []; changed(); showChord(); };
      q('chordDel').onclick = () => { if (harmony.length < 2) return; remember(); harmony.splice(chord, 1); chord = 0; changed(); showChord(); };
      q('keys').onpointerdown = e => {
        const r = q('keys').getBoundingClientRect(), p = keyAt(e.clientX - r.left, e.clientY - r.top); if (p === null) return;
        const cur = harmony[chord]; if (!cur) return; remember();
        const i = cur.notes.findIndex(n => Math.round(n) === p);
        if (i >= 0) cur.notes.splice(i, 1); else { cur.notes.push(p); tone(p); }
        cur.notes.sort((a, b) => a - b); changed(); showChord();
      };
      q('chordText').onchange = () => {
        const words = q('chordText').value.split(/[\s,]+/).filter(Boolean), v = words.map(parsePitch);
        if (v.some(x => !(x >= 1 && x <= 127))) { q('libMsg').textContent = 'Pitches: use names (C4, Eb3, F#5, C4+50) or MIDI numbers 1–127.'; return; }
        remember(); harmony[chord].notes = [...new Set(v)].sort((a, b) => a - b); changed(); showChord();
      };
      q('libSave').onclick = saveItem;
      q('libList').onchange = e => { if (e.target.value) loadItem(e.target.value); e.target.value = ''; };
      q('libDrop').onclick = () => { const name = q('libName').value.trim(), kind = tab === 'harmony' ? 'chords' : 'line'; if (!name) { q('libMsg').textContent = 'Type the name of the item to remove.'; return; } library.drop(name, kind); q('libMsg').textContent = 'Removed “' + name + '”.'; libraryUI(); };
      q('midi').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) importMidi(f); };
      q('midiUse').onclick = useTrack;
      { const out = document.getElementById('outAudio'); let raf = 0, last = 0;
        const tick = ts => { if (out.paused) { playT = null; drawDiagram(); raf = 0; return; } if (ts - last > 33) { playT = out.currentTime; drawDiagram(); last = ts; } raf = requestAnimationFrame(tick); };
        out?.addEventListener('play', () => { if (!raf) raf = requestAnimationFrame(tick); }); }
      new ResizeObserver(() => redraw()).observe(q('diagram'));
      setTab(tab); showSel(); showChord(); showSounds();
    }
    function update() { if (!q('diagram')) return; showChord(); showSel(); redraw(); }

    function problem() {
      const n = bankCount(), m = mode();
      if (LINE && !line.length) return 'Write at least one note in the line (Line tab).';
      if (!m.none && !activeChords().some(c => c.notes.length)) return 'Choose the pitches of the harmonic ' + (m.field ? 'field' : 'set') + ' (Harmony tab).';
      if (!m.none && m.changing && activeChords().some(c => !c.notes.length)) return 'Every chord of a changing harmony needs at least one pitch (Harmony tab).';
      for (const id of ['sndfirst', 'sndlast']) if (has(id)) { const rows = ctx.curves.rows(id); if (rows.some(r => r.v > n)) return id + ' goes above the number of sounds in the bank (' + n + ').'; }
      if (LINE && line.some(x => x.p < 1 || x.p > 127)) return 'Line pitches must lie between MIDI 1 and 127.';
      if (has('minpich') && m.set) {
        const T = dur(); let any = false;
        for (let i = 0; i <= 100 && !any; i++) { const t = T * i / 100, a = V('minpich', t), b = V('maxpich', t); any = harmonyPitches(t, Math.min(a, b), Math.max(a, b)).length > 0; }
        if (!any) return 'No pitch of the harmonic set lies between minpich and maxpich: CDP stops with “The harmonic set specified does not tally with the range”.';
      }
      return '';
    }
    function argument(tables) { tables[PATH] = text(); return PATH; }
    function loadText(name, value) {
      if (name !== PATH) return undefined;
      const d = parse(value), m = mode(), want = (LINE ? 1 : 0) + (m.none ? 0 : 1);
      if (d.lists.length < want) throw Error('this mode needs ' + want + ' note list' + (want > 1 ? 's' : '') + ' (' + [LINE && 'the line', !m.none && 'the harmony'].filter(Boolean).join(', then ') + '); the file has ' + d.lists.length);
      remember(); refs = d.pitches.slice();
      let k = 0;
      if (LINE) line = d.lists[k++].map(x => ({t: x.t, p: x.p}));
      if (!m.none) { const by = new Map(); for (const x of d.lists[k++]) by.set(m.changing ? x.t : 0, [...(by.get(m.changing ? x.t : 0) || []), x.p]); harmony = [...by].map(([t, notes]) => ({t, notes: notes.sort((a, b) => a - b)})); chord = 0; }
      sel.clear(); showSounds(); showSel(); showChord();
      return d.pitches.length + ' sound pitch' + (d.pitches.length > 1 ? 'es' : '') + (LINE ? ', ' + line.length + ' line notes' : '') + (m.none ? '' : ', ' + harmony.length + ' chord' + (harmony.length > 1 ? 's' : ''));
    }
    const save = () => ({texture: {refs: [...refs], line: line.map(n => ({t: n.t, p: n.p})), harmony: harmony.map(c => ({t: c.t, notes: [...c.notes]})), snap, grid, diagramH, tab}});
    function restore(p) {
      const t = p.texture; if (!t) return;
      if (Array.isArray(t.refs) && t.refs.every(Number.isFinite)) refs = t.refs.slice();
      if (LINE && validNotes(t.line)) line = t.line.map(n => ({t: n.t, p: n.p}));
      if (Array.isArray(t.harmony) && t.harmony.length && t.harmony.every(c => Number.isFinite(c?.t) && Array.isArray(c.notes) && c.notes.every(Number.isFinite))) harmony = t.harmony.map(c => ({t: c.t, notes: [...c.notes]}));
      if (['semitone', 'quarter', 'free'].includes(t.snap)) snap = t.snap;
      if ([0, .01, .05, .1, .25, .5].includes(t.grid)) grid = t.grid;
      if (Number.isFinite(t.diagramH)) diagramH = clamp(t.diagramH, 160, 1000);
      chord = 0; sel.clear();
      if (q('diagram')) { q('diagram').style.height = diagramH + 'px'; if (LINE) { q('snap').value = snap; q('grid').value = String(grid); } if (['line', 'harmony', 'sounds'].includes(t.tab) && (LINE || t.tab !== 'line')) setTab(t.tab); showSounds(); }
    }
    return {mount, update, problem, argument, loadText, save, restore,
      slotChange: () => { pitchesLine(); showSounds(); },
      bankMove: (i, j) => { pitchesLine(); [refs[i], refs[j]] = [refs[j], refs[i]]; },
      bankDrop: i => { refs.splice(i, 1); },
      get text() { return text(); }, get line() { return line; }, set line(v) { line = v; }, get harmony() { return harmony; }, set harmony(v) { harmony = v; },
      get refs() { return refs; }, decorBoxes, setTab};
  };
})();
