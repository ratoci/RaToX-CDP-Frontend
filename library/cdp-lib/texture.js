// Texture editor · loaded only by the TEXTURE pages, after cdp-lib.js (as maquette.js for the mixfile pages).
// Design: archive/working-papers/design-notes/texture-design.md (approved 2026-12-21). Source: CDP8 dev/texture (texprepro.c, texture1-5.c).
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
  // Pitch as text and back.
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
  // Numbers for the file: at most six decimals, no exponent.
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
    // One pass per track: delta times, tempo events, note-ons and note-offs.
    for (let k = 0; k < ntracks && p + 8 <= bytes.length; k++) {
      if (tag(p) !== 'MTrk') break;
      const end = p + 8 + dv.getUint32(p + 4); let q = p + 8, tick = 0, status = 0, name = '';
      const notes = [], open = new Map();
      const vlq = () => { let v = 0, b; do { b = bytes[q++]; v = (v << 7) | (b & 127); } while (b & 128); return v; };
      while (q < end) {
        tick += vlq(); let b = bytes[q];
        if (b & 128) { status = b; q++; }
        if (status === 0xff) { const type = bytes[q++], len = vlq(); if (type === 0x51) tempos.push({tick, us: (bytes[q] << 16) | (bytes[q + 1] << 8) | bytes[q + 2]}); if (type === 3) name = new TextDecoder().decode(bytes.subarray(q, q + len)); q += len; continue; }
        if (status === 0xf0 || status === 0xf7) { q += vlq(); continue; }
        const hi = status >> 4, a = bytes[q++], two = hi !== 0xc && hi !== 0xd, v = two ? bytes[q++] : 0;
        if (hi === 0x9 && v > 0) { const n = {tick, p: a, vel: v, end: null}; notes.push(n); open.set(a, [...(open.get(a) || []), n]); }
        else if (hi === 0x8 || (hi === 0x9 && v === 0)) { const l = open.get(a); if (l?.length) l.shift().end = tick; }
      }
      tracks.push({name: name || 'Track ' + (k + 1), notes}); p = end;
    }
    tempos.sort((a, b) => a.tick - b.tick);
    // Ticks to seconds, through all tempo changes before them.
    const seconds = tick => { let s = 0, last = 0, us = 500000; for (const t of tempos) { if (t.tick > tick) break; s += (t.tick - last) * us / division / 1e6; last = t.tick; us = t.us; } return s + (tick - last) * us / division / 1e6; };
    return tracks.filter(t => t.notes.length).map(t => ({name: t.name, notes: t.notes.map(n => ({t: seconds(n.tick), p: n.p, vel: n.vel, dur: n.end === null ? .25 : Math.max(.001, seconds(n.end) - seconds(n.tick))}))}));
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
  // What each CDP mode needs: field or set, fixed or changing, or no harmony.
  const MODE = m => ({field: m === 1 || m === 2, set: m === 3 || m === 4, changing: m === 2 || m === 4, none: m === 5});
  const validNotes = a => Array.isArray(a) && a.every(n => Number.isFinite(n?.t) && Number.isFinite(n?.p));
  let audioCtx = null;
  // Short test tone for the keyboards.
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
    // What this page's program reads: a line or a rhythm, motifs or ornaments, groups.
    const S = ctx.state, P = 'tx', q = id => document.getElementById(P + id);
    // line: 'pitch' (a written line: DECORATED, ORNATE), 'rhythm' (only its times: TIMED, TGROUPED, TMOTIFS) or none.
    // motifs: 'motifs' (MOTIFS, TMOTIFS) or 'ornaments' (ORNATE): fully written note lists (time, pitch, level, length).
    const LINE = opts.line === 'rhythm' ? 'rhythm' : opts.line ? 'pitch' : '', MOTIFS = opts.motifs === 'ornaments' ? 'ornaments' : opts.motifs ? 'motifs' : '';
    const GROUPS = !!opts.groups, ONE = MOTIFS === 'ornaments' ? 'ornament' : 'motif';
    // Editor state (saved in presets under "texture").
    let refs = [];   // assumed MIDI pitch of each bank slot
    let line = LINE === 'pitch' ? [{t: 0, p: 60}, {t: .5, p: 64}, {t: 1, p: 67}, {t: 1.5, p: 72}] : LINE === 'rhythm' ? [{t: 0, p: 60}, {t: .5, p: 60}, {t: .75, p: 60}, {t: 1.5, p: 60}] : [];
    // the manual's motif example, shortened (MOTIFS example 1)
    let motifs = MOTIFS ? [[{t: 0, p: 60, amp: 70, dur: .3}, {t: .1, p: 61, amp: 50, dur: .3}, {t: .2, p: 66, amp: 50, dur: .3}, {t: .3, p: 67, amp: 60, dur: .3}, {t: .4, p: 72, amp: 80, dur: .3}]] : [];
    let mi = 0;   // the motif shown in the roll
    let harmony = [{t: 0, notes: [60, 63, 67, 70]}];   // the manual's example field (C minor 7th)
    let snap = 'semitone', grid = .05, diagramH = 300, tab = LINE ? 'line' : MOTIFS ? 'motifs' : 'harmony', chord = 0, sel = new Set(), playT = null;
    let undo = [];
    // the note list the roll edits: the line (rhythm) or the shown motif
    const rollKind = () => tab === 'motifs' ? 'motif' : LINE;
    const cur = () => tab === 'motifs' ? (motifs[mi] || []) : line;
    const setCur = a => { if (tab === 'motifs') motifs[mi] = a; else line = a; };
    const mode = () => MODE(ctx.mode);
    const dur = () => ctx.duration || 10;
    // Parameter values at a time, from the page's curves.
    const V = (id, t) => ctx.curves?.lane(id) ? ctx.curves.valueAt(id, t) : NaN;
    const has = id => !!ctx.curves?.lane(id);

    // ---- data
    const sortNotes = a => a.sort((x, y) => x.t - y.t || x.p - y.p);
    const chordsSorted = () => [...harmony].sort((a, b) => a.t - b.t);
    // Chords in force: one at time 0 in the fixed modes, all of them in the changing modes.
    function activeChords() { const m = mode(); if (m.none) return []; const c = chordsSorted(); return m.changing ? c : c.slice(0, 1).map(x => ({...x, t: 0})); }
    function chordAt(t) { const c = activeChords(); let k = c[0]; for (const x of c) if (x.t <= t + 1e-9) k = x; return k; }
    // Pitches available between two limits: a field repeats in every octave, a set does not.
    function harmonyPitches(t, lo, hi) {
      const c = chordAt(t); if (!c) return [];
      if (!mode().field) return c.notes.filter(p => p >= lo && p <= hi);
      const out = []; for (const p of c.notes) for (let o = p - 12 * Math.ceil((p - lo) / 12); o <= hi; o += 12) if (o >= lo) out.push(o);
      return out.sort((a, b) => a - b);
    }
    const bankCount = () => Math.max(1, ctx.bank?.length || 0);
    function pitchesLine() { const n = bankCount(); while (refs.length < n) refs.push(60); return refs.slice(0, n); }
    // The note lists in the order CDP reads them: line, harmony, motifs.
    function lists() {
      const out = [];
      if (LINE) out.push(sortNotes([...line]).map(n => ({t: n.t, p: n.p})));
      const c = activeChords();
      if (c.length) out.push(c.flatMap(x => [...x.notes].sort((a, b) => a - b).map(p => ({t: x.t, p}))));
      for (const m of motifs) out.push(sortNotes([...m]).map(n => ({t: n.t, p: n.p, amp: n.amp, dur: n.dur})));
      return out;
    }
    const text = () => write({pitches: pitchesLine(), lists: lists()});
    // Undo stores the whole editor state.
    function remember() { undo.push(JSON.stringify({line, harmony, refs, motifs, mi})); if (undo.length > 100) undo.shift(); }
    // Repeats of a line or rhythm (texprepro.c extend_timeset): after the last note the next repeat starts skiptime
    // later, so one repeat lasts (last − first) + skiptime (verified by render).
    function period() { const n = sortNotes([...line]); return n.length ? n.at(-1).t - n[0].t + Math.max(Number(S.skip) || 0, 1e-3) : Math.max(Number(S.skip) || 0, 1e-3); }
    function lineEvents(T, max = 4000) {
      const n = sortNotes([...line]), out = []; if (!n.length) return out; const per = period();
      for (let r = 0; r < 2000 && out.length < max; r++) { const base = r * per; if (n[0].t + base > T) break; for (const x of n) { const t = x.t + base; if (t <= T) out.push({t, p: x.p, r, src: x}); } }
      return out;
    }
    // Average event onsets, from the packing curve.
    function packOnsets(T) { const out = []; let t = 0, k = 0; while (t < T && k < 4000) { out.push(t); t += Math.max(V('packing', t), 1e-3); k++; } return out; }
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
    // Pitch range of the diagram, from the band, the line, the ornaments and the harmony.
    function pitchRange() {
      let lo = Infinity, hi = -Infinity; const T = dur();
      const take = v => { if (Number.isFinite(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v); } };
      if (has('minpich')) for (let i = 0; i <= 60; i++) { take(V('minpich', T * i / 60)); take(V('maxpich', T * i / 60)); }
      if (LINE === 'pitch') { const r = has('gpranghi') ? V('gpranghi', 0) : 7, span = mode().none ? r : r * 2; for (const n of line) { take(n.p - span); take(n.p + span); } }
      if (MOTIFS === 'ornaments' && motifs.length) for (const n of line) for (const o of motifs[0]) { take(n.p + o.p - motifs[0][0].p); take(n.p + o.p - motifs[0].at(-1).p); }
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
    // ORNATE (texture4.c setup_ornament, getnotetime): the ornament's times × multiplier (multlo–multhi), from the line
    // note (after: the ornament starts on the note) or ending on it (before); plain ornate chooses at random.
    function ornamentGhosts(n, t) {
      const m = sortNotes([...motifs[0]]), mult = V('multlo', t) || 1, v = Math.round(S.variant ?? 0), out = [];
      if (v !== 1) out.push({alpha: v ? 1 : .6, notes: m.map(o => ({t: t + (o.t - m[0].t) * mult, p: n.p + o.p - m[0].p, dur: o.dur * mult}))});
      if (v !== 2) out.push({alpha: v ? 1 : .6, notes: m.map(o => ({t: t - (m.at(-1).t - o.t) * mult, p: n.p + o.p - m.at(-1).p, dur: o.dur * mult}))});
      return out;
    }
    // The diagram shows the rules of the texture, not the random events of a render.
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
      // Harmony lines: strong for the chosen pitches, faint for their octaves.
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
      }
      {   // onsets: from packing and scatter (untimed textures) or the rhythm repeated (timed textures)
        const y0 = h - M.b + 2;
        if (has('packing')) for (const t of packOnsets(T)) {
          const pack = Math.max(V('packing', t), 1e-3), sc = Math.min(V('scatter', t), 10) * pack;
          c.fillStyle = '#ffb17855'; c.fillRect(X(Math.max(0, t - sc)), y0, X(t) - X(Math.max(0, t - sc)), 5);
          c.fillStyle = '#ffb178'; c.fillRect(X(t), y0 - 1, 1, 7);
        }
        if (LINE === 'rhythm') for (const e of lineEvents(T)) { c.fillStyle = e.r ? '#ffb178aa' : '#ffb178'; c.fillRect(X(e.t) - 1, y0 - 1, 2, 7); }
        if (LINE === 'rhythm') { c.strokeStyle = '#ffffff33'; c.setLineDash([4, 4]); for (let r = 1, per = period(), t0 = sortNotes([...line])[0]?.t || 0; t0 + r * per <= T && r < 500; r++) { c.beginPath(); c.moveTo(X(t0 + r * per), M.t); c.lineTo(X(t0 + r * per), h - M.b); c.stroke(); } c.setLineDash([]); }
      }
      const onsets = () => has('packing') ? packOnsets(T) : LINE === 'rhythm' ? lineEvents(T).map(e => e.t) : [];
      if (GROUPS && has('gppakhi')) {   // where each group can reach: up to gpsizehi onsets, gppakhi apart, from its first event
        const y = h - M.b - 6;
        for (const t of onsets()) { const far = Math.max(V('gpsizehi', t), V('gpsizelo', t)) * Math.max(V('gppakhi', t), V('gppaklo', t)) / 1000, near = Math.min(V('gpsizehi', t), V('gpsizelo', t)) * Math.min(V('gppakhi', t), V('gppaklo', t)) / 1000;
          c.fillStyle = 'rgba(160,140,255,.25)'; c.fillRect(X(t), y - 4, X(t + far) - X(t), 8); c.fillStyle = 'rgba(190,175,255,.7)'; c.fillRect(X(t), y - 1, X(t + near) - X(t), 2); }
      }
      if (MOTIFS === 'motifs' && motifs[0]?.length && has('minpich')) {   // each onset starts a motif; the first motif drawn at the band's centre, time × multlo
        const m = sortNotes([...motifs[0]]), t0 = m[0].t;
        for (const t of onsets()) {
          const mid = (V('minpich', t) + V('maxpich', t)) / 2, mult = V('multlo', t) || 1, mult2 = V('multhi', t) || 1;
          c.strokeStyle = 'rgba(190,175,255,.35)'; c.beginPath(); c.moveTo(X(t), Y(mid) - 8); c.lineTo(X(t + (m.at(-1).t - t0) * Math.max(mult, mult2)), Y(mid) - 8); c.stroke();
          for (const n of m) { const x = X(t + (n.t - t0) * mult), y = Y(mid + n.p - m[0].p); c.fillStyle = 'rgba(200,188,255,.75)'; c.fillRect(x, y - 2, Math.max(2, X(t + (n.t - t0) * mult + n.dur * mult) - x), 4); }
        }
      }
      if (LINE === 'pitch') {   // DECORATED, ORNATE: the line, repeated (last note + skiptime), and each decoration or ornament
        const per = period(), notes = sortNotes([...line]), discard = !!S.discard;
        for (let r = 0, base = 0; notes.length && notes[0].t + base <= T && r < 500; r++, base = r * per) {
          const alpha = r ? .45 : 1;
          notes.forEach((n, i) => {
            const t = base + n.t; if (t > T) return;
            if (has('gppakhi')) {
              const b = decorBoxes(n, t);
              for (const [ta, tb] of b.times) for (const [pa, pb] of b.pitchSpans) {
                c.fillStyle = 'rgba(160,140,255,' + (.18 * alpha) + ')'; c.fillRect(X(ta), Y(pb), X(tb) - X(ta), Y(pa) - Y(pb));
                c.strokeStyle = 'rgba(190,175,255,' + (.6 * alpha) + ')'; c.strokeRect(X(ta), Y(pb), X(tb) - X(ta), Y(pa) - Y(pb));
              }
            }
            if (MOTIFS === 'ornaments' && motifs[0]?.length) for (const g of ornamentGhosts(n, t)) {
              c.fillStyle = 'rgba(200,188,255,' + (.7 * alpha * g.alpha) + ')';
              for (const o of g.notes) c.fillRect(X(o.t), Y(o.p) - 2, Math.max(2, X(o.t + o.dur) - X(o.t)), 4);
            }
            const nx = i + 1 < notes.length ? base + notes[i + 1].t : base + per;
            c.strokeStyle = 'rgba(255,255,255,' + (.35 * alpha) + ')'; c.beginPath(); c.moveTo(X(t), Y(n.p)); c.lineTo(X(Math.min(nx, T)), Y(n.p)); c.stroke();
            c.beginPath(); c.arc(X(t), Y(n.p), 4, 0, 2 * Math.PI);
            if (discard) { c.strokeStyle = 'rgba(255,255,255,' + alpha + ')'; c.stroke(); } else { c.fillStyle = 'rgba(255,255,255,' + alpha + ')'; c.fill(); }
          });
          if (r) { c.strokeStyle = '#ffffff33'; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(X(base), M.t); c.lineTo(X(base), h - M.b); c.stroke(); c.setLineDash([]); }
        }
        // handles on the first note's decoration: right/left edge = gppakhi, top = gpranghi
        if (notes.length && has('gppakhi')) for (const hd of handles()) { c.fillStyle = dhover === hd.id || ddrag?.id === hd.id ? '#ffffff' : '#c8bcff'; c.fillRect(hd.x - 4, hd.y - 4, 8, 8); }
      }
      c.restore();
      if (playT !== null) { c.strokeStyle = '#ffffff'; c.beginPath(); c.moveTo(X(playT), M.t); c.lineTo(X(playT), h - M.b); c.stroke(); }
    }
    // Two handles on the first line note, for the longest gap and the widest range.
    function handles() {
      if (LINE !== 'pitch' || !dview || !line.length || !has('gppakhi')) return [];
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
    // Pointer on the diagram: drags a band edge or a handle, which changes the parameter.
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
    // Values under the pointer.
    function readout(x, y) {
      if (!dview) return; const t = dview.tOf(x), p = dview.pOf(y);
      let s = fmt(t, 3) + ' s · ' + noteName(Math.round(p * 2) / 2) + ' (MIDI ' + fmt(p, 1) + ')';
      if (has('minpich')) s += ' · band ' + fmt(V('minpich', t), 2) + '–' + fmt(V('maxpich', t), 2) + ' · packing ' + fmt(V('packing', t), 3) + ' s';
      if (LINE === 'rhythm') s += ' · one repeat ' + fmt(period(), 3) + ' s';
      if (MOTIFS) s += ' · ' + ONE + ' × ' + fmt(V('multlo', t), 2) + '–' + fmt(V('multhi', t), 2);
      if (GROUPS && has('gppakhi')) s += ' · group: ' + fmt(V('gpsizelo', t), 0) + '–' + fmt(V('gpsizehi', t), 0) + ' events, ' + fmt(V('gppaklo', t), 1) + '–' + fmt(V('gppakhi', t), 1) + ' ms apart';
      if (LINE === 'pitch' && has('gppakhi')) s += ' · decoration: ' + fmt(V('gpsizelo', t), 0) + '–' + fmt(V('gpsizehi', t), 0) + ' events, ' + fmt(V('gppaklo', t), 1) + '–' + fmt(V('gppakhi', t), 1) + ' ms apart';
      const hd = dhover || ddrag?.id; if (hd) s += ' · drag: ' + {minpich: 'minpich', maxpich: 'maxpich', gppakhi: 'gppakhi (longest gap in a decoration)', gpranghi: 'gpranghi (widest decoration)'}[hd];
      q('dread').textContent = s;
    }

    // ---- line roll (DECORATED)
    let rview = null, rdrag = null, rhover = null;
    const pitchSnap = p => snap === 'semitone' ? Math.round(p) : snap === 'quarter' ? Math.round(p * 2) / 2 : Math.round(p * 100) / 100;
    const timeSnap = t => grid ? Math.round(t / grid) * grid : Math.round(t * 1000) / 1000;
    // The roll edits the line (pitch: time and pitch; rhythm: times only) or a motif / ornament (time, pitch, length, level).
    function rollRange() {
      const k = rollKind(), notes = cur();
      let lo = Infinity, hi = -Infinity; for (const n of notes) { lo = Math.min(lo, n.p); hi = Math.max(hi, n.p); }
      if (!Number.isFinite(lo)) { lo = 55; hi = 72; }
      lo = Math.floor(lo - 5); hi = Math.ceil(hi + 5); if (hi - lo < 24) { const m = Math.round((lo + hi) / 2); lo = m - 12; hi = m + 12; }
      const last = notes.reduce((a, n) => Math.max(a, n.t + (k === 'motif' ? n.dur || 0 : 0)), 0);
      const T = k === 'motif' ? Math.max(1, last + .2) * 1.1 : Math.max(period() + (sortNotes([...line])[0]?.t || 0), last + .5, 1) * 1.1;
      return {lo: clamp(lo, 0, 104), hi: clamp(hi, 24, 128), T};
    }
    // Note roll. The rhythm form has one row, because CDP reads only the times.
    function drawRoll() {
      const cv = q('roll'); if (!cv || q('tabroll').hidden) return; const s = surface(cv); if (!s) return; const {ctx: c, w, h} = s;
      const kind = rollKind(), RH = kind === 'rhythm';
      const {lo, hi, T} = rollRange(), K = RH ? 8 : 40, M = {t: 6, b: 22, r: 8};
      const X = t => K + t / T * (w - K - M.r), Y = p => RH ? M.t + (h - M.t - M.b) / 2 : M.t + (hi - p) / (hi - lo) * (h - M.t - M.b), rowH = RH ? 30 : (h - M.t - M.b) / (hi - lo);
      rview = {lo, hi, T, K, M, X, Y, rowH, tOf: x => (x - K) / (w - K - M.r) * T, pOf: y => RH ? 60 : hi - (y - M.t) / (h - M.t - M.b) * (hi - lo)};
      c.fillStyle = '#172e31'; c.fillRect(0, 0, w, h);
      if (RH) { c.fillStyle = '#203b3d'; c.fillRect(K, Y(60) - rowH / 2, w - K - M.r, rowH); }
      else {
        const hp = new Set(harmonyPitches(0, lo, hi).map(p => Math.round(p * 100)));
        for (let p = Math.ceil(lo); p < hi; p++) {
          const black = [1, 3, 6, 8, 10].includes(((p % 12) + 12) % 12), y = Y(p + .5);
          c.fillStyle = kind === 'pitch' && hp.has(p * 100) ? '#2c5a52' : black ? '#1c3436' : '#203b3d'; c.fillRect(K, y, w - K - M.r, rowH);
          c.fillStyle = black ? '#26302f' : '#d8e2df'; c.fillRect(0, y + .5, K - 2, rowH - 1);
          if (p % 12 === 0) { c.fillStyle = '#26302f'; c.font = '10px system-ui'; c.textAlign = 'left'; c.fillText(noteName(p), 3, y + rowH - 2); }
        }
      }
      c.font = '11px ui-monospace,monospace'; c.textAlign = 'center'; c.fillStyle = '#8fa9a4';
      const step = [.05, .1, .25, .5, 1, 2, 5, 10].find(s => T / s <= 14) || 20;
      for (let t = 0; t <= T + 1e-9; t += step) { c.strokeStyle = '#2b4547'; c.beginPath(); c.moveTo(X(t), M.t); c.lineTo(X(t), h - M.b); c.stroke(); c.fillText(fmt(t, 2), X(t), h - 6); }
      const notes = sortNotes([...cur()]), times = [...new Set(notes.map(n => n.t))];
      if (kind !== 'motif') {   // where the next repeat starts: skiptime after the last note
        const rep = (notes[0]?.t || 0) + period();
        if (rep <= T) { c.strokeStyle = '#ffb178'; c.setLineDash([5, 4]); c.beginPath(); c.moveTo(X(rep), M.t); c.lineTo(X(rep), h - M.b); c.stroke(); c.setLineDash([]); c.fillStyle = '#ffb178'; const lbl = 'repeat (last note + skiptime)', right = X(rep) + 4 + c.measureText(lbl).width < w; c.textAlign = right ? 'left' : 'right'; c.fillText(lbl, X(rep) + (right ? 4 : -4), M.t + 12); }
      }
      // Ring around the note that CDP will decorate.
      // the decorated note of each chord: the first listed (the page lists chord notes from low to high), the top (-h) or all (-e)
      const marked = n => { if (kind !== 'pitch' || !has('gppakhi') && MOTIFS !== 'ornaments') return false; if (S.everyNote) return true; const group = notes.filter(m => m.t === n.t); return S.topNote ? n === group.at(-1) : n === group[0]; };
      for (const n of notes) {
        const k = times.indexOf(n.t), x = X(n.t), y = Y(n.p), on = sel.has(n);
        if (kind === 'motif') {   // length as the bar, level as its height
          const x2 = Math.max(x + 3, X(n.t + n.dur)), hh = rowH * (.25 + .65 * clamp(n.amp, 0, 127) / 127);
          c.fillStyle = on ? '#ffd2a8' : '#c8bcff'; c.fillRect(x, y - hh / 2, x2 - x, hh);
          c.fillStyle = on ? '#ffb178' : '#ffffff'; c.fillRect(x2 - 3, y - hh / 2, 3, hh);
        } else if (RH) { c.fillStyle = on ? '#ffb178' : '#a4c7c0'; c.fillRect(x - 1, y - rowH / 2, 2, rowH); }
        else {
          const nx = k + 1 < times.length ? times[k + 1] : (notes[0]?.t || 0) + period();
          c.fillStyle = on ? '#ffd2a8' : '#a4c7c0'; c.fillRect(x, y - rowH * .3, Math.max(2, X(nx) - x - 2), rowH * .6);
        }
        c.beginPath(); c.arc(x, y, 5, 0, 2 * Math.PI); c.fillStyle = on ? '#ffb178' : '#ffffff'; c.fill();
        if (marked(n)) { c.strokeStyle = '#c8bcff'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 8, 0, 2 * Math.PI); c.stroke(); c.lineWidth = 1; }
        const cents = Math.round((n.p - Math.round(n.p)) * 100);
        if (cents && !RH) { c.fillStyle = '#ffd2a8'; c.textAlign = 'left'; c.fillText((cents > 0 ? '+' : '−') + Math.abs(cents) + '¢', x + 9, y - 6); }
      }
    }
    // Note under the pointer, or the right end of a motif note.
    function rollHit(x, y) {
      if (!rview) return null; let best = null, bd = 9;
      for (const n of cur()) { const d = Math.hypot(rview.X(n.t) - x, rview.Y(n.p) - y); if (d < bd) { bd = d; best = {n, part: 'head'}; } }
      if (best) return best;
      if (rollKind() === 'motif') for (const n of cur()) {   // the bar: its right end sets the length
        const x1 = rview.X(n.t), x2 = Math.max(x1 + 3, rview.X(n.t + n.dur)), yy = rview.Y(n.p);
        if (Math.abs(y - yy) <= rview.rowH / 2 + 2 && x >= x1 && x <= x2 + 4) return {n, part: x >= x2 - 5 ? 'end' : 'head'};
      }
      return null;
    }
    // Pointer and keys on the roll: add, select, drag, change length, remove, transpose.
    function wireRoll(cv) {
      const at = e => { const r = cv.getBoundingClientRect(); return {x: e.clientX - r.left, y: e.clientY - r.top}; };
      cv.tabIndex = 0;
      cv.onpointerdown = e => {
        if (!rview) return; const {x, y} = at(e); cv.focus(); const kind = rollKind();
        if (x < rview.K && kind !== 'rhythm') { tone(Math.round(rview.pOf(y))); return; }   // the keyboard
        const hit = rollHit(x, y); let n = hit?.n;
        if (n && (e.altKey || e.button === 2)) { remember(); setCur(cur().filter(m => m !== n)); sel.delete(n); changed(); showSel(); return; }
        if (hit?.part === 'end') { remember(); sel = new Set([n]); rdrag = {x, y, end: n, dur: n.dur}; cv.setPointerCapture(e.pointerId); showSel(); return; }
        if (!n) {
          remember(); const list = cur();
          let t = clamp(timeSnap(rview.tOf(x)), 0, 3600);
          if (e.shiftKey && list.length && kind !== 'rhythm') t = list.reduce((a, m) => Math.abs(m.t - rview.tOf(x)) < Math.abs(a - rview.tOf(x)) ? m.t : a, list[0].t);   // add to the nearest chord
          const last = [...sel][0];
          n = {t, p: clamp(pitchSnap(rview.pOf(y)), 1, 127)};
          if (kind === 'motif') { n.amp = last?.amp ?? 64; n.dur = last?.dur ?? .25; }
          list.push(n); sel = new Set([n]); if (kind !== 'rhythm') tone(n.p);
        } else { remember(); if (e.shiftKey) { sel.has(n) ? sel.delete(n) : sel.add(n); } else if (!sel.has(n)) sel = new Set([n]); if (kind !== 'rhythm') tone(n.p); }
        rdrag = {x, y, start: [...sel].map(m => ({m, t: m.t, p: m.p}))}; cv.setPointerCapture(e.pointerId); changed(); showSel();
      };
      cv.onpointermove = e => {
        const {x, y} = at(e);
        if (!rdrag) {
          const hit = rollHit(x, y), kind = rollKind();
          cv.style.cursor = x < (rview?.K || 0) && kind !== 'rhythm' ? 'pointer' : hit?.part === 'end' ? 'ew-resize' : hit ? 'move' : 'crosshair';
          if (rview) q('rread').textContent = fmt(rview.tOf(x), 3) + ' s' + (kind === 'rhythm' ? '' : ' · ' + noteName(rview.pOf(y))) + (hit ? ' · note' + (kind === 'rhythm' ? '' : ' ' + noteName(hit.n.p)) + ' at ' + fmt(hit.n.t, 3) + ' s' + (kind === 'motif' ? ', length ' + fmt(hit.n.dur, 3) + ' s, level ' + fmt(hit.n.amp, 0) : '') : '');
          return;
        }
        if (rdrag.end) { rdrag.end.dur = clamp(timeSnap(rdrag.dur + rview.tOf(x) - rview.tOf(rdrag.x)), .001, 3600); if (rdrag.end.dur < .001) rdrag.end.dur = .001; changed(); showSel(); return; }
        const dt = rview.tOf(x) - rview.tOf(rdrag.x), dp = rview.pOf(y) - rview.pOf(rdrag.y);
        for (const s of rdrag.start) { s.m.t = clamp(timeSnap(s.t + dt), 0, 3600); s.m.p = clamp(pitchSnap(s.p + dp), 1, 127); }
        changed(); showSel();
      };
      cv.onlostpointercapture = () => { rdrag = null; };
      cv.oncontextmenu = e => e.preventDefault();
      cv.onkeydown = e => {
        if ((e.key === 'Delete' || e.key === 'Backspace') && sel.size) { e.preventDefault(); remember(); setCur(cur().filter(m => !sel.has(m))); sel.clear(); changed(); showSel(); }
        if ((e.key === 'z' || e.key === 'Z') && (e.metaKey || e.ctrlKey)) { e.preventDefault(); undoStep(); }
        if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && rollKind() !== 'rhythm') { if (!sel.size) return; e.preventDefault(); remember(); const d = (e.key === 'ArrowUp' ? 1 : -1) * (e.shiftKey ? 12 : snap === 'quarter' ? .5 : 1); for (const m of sel) m.p = clamp(m.p + d, 1, 127); changed(); showSel(); }
      };
    }
    // Undo restores the state and refreshes every tab.
    function undoStep() { const u = undo.pop(); if (!u) return; const o = JSON.parse(u); line = o.line; harmony = o.harmony; refs = o.refs; motifs = o.motifs || motifs; mi = Math.min(o.mi ?? 0, Math.max(0, motifs.length - 1)); sel.clear(); changed(); showSel(); showChord(); showSounds(); motifBar(); }
    // Fields of the selected note.
    function showSel() {
      if (!q('selT')) return; const one = sel.size === 1 ? [...sel][0] : null, kind = rollKind(), list = cur();
      for (const id of ['selT', 'selP', 'selA', 'selD', 'selDel']) q(id).disabled = !sel.size;
      for (const id of ['selT', 'selP', 'selA', 'selD']) if (!one) q(id).disabled = true;
      q('selPbox').hidden = kind === 'rhythm'; q('selAbox').hidden = q('selDbox').hidden = kind !== 'motif';
      if (one && document.activeElement !== q('selT')) q('selT').value = fmt(one.t, 6);
      if (one && document.activeElement !== q('selP')) q('selP').value = noteName(one.p);
      if (one && kind === 'motif') { if (document.activeElement !== q('selA')) q('selA').value = fmt(one.amp, 3); if (document.activeElement !== q('selD')) q('selD').value = fmt(one.dur, 6); }
      if (!one) { q('selT').value = ''; q('selP').value = sel.size ? sel.size + ' notes' : ''; q('selA').value = q('selD').value = ''; }
      const nt = new Set(list.map(n => n.t)).size;
      q('lineInfo').textContent = list.length + ' note' + (list.length === 1 ? '' : 's') + (kind === 'motif' ? ' in ' + ONE + ' ' + (mi + 1) : kind === 'rhythm' ? ' in the rhythm' : ' in the line, ' + nt + ' time' + (nt === 1 ? '' : 's')) + (kind !== 'motif' ? '; one repeat lasts ' + fmt(period(), 3) + ' s' : '');
      q('clear').textContent = kind === 'motif' ? 'Clear ' + ONE : kind === 'rhythm' ? 'Clear rhythm' : 'Clear line';
    }
    // Menu of motifs.
    function motifBar() {
      if (!q('motifSel')) return;
      q('motifSel').replaceChildren(...motifs.map((m, i) => new Option(ONE[0].toUpperCase() + ONE.slice(1) + ' ' + (i + 1) + ' · ' + m.length + ' notes', i)));
      q('motifSel').value = String(mi); q('motifDel').disabled = motifs.length < 2;
    }

    // ---- harmony: chords on a time strip, keyboard and typed pitches
    // Chords on the time strip.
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
    // Keyboard from C1 to C8; in a harmonic field the octaves of the chosen notes are shown faintly.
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
    // Fields and views of the selected chord.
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
    // One row per sound of the bank, with the pitch CDP should assume for it.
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
    // library kinds: 'line' (lines and rhythms), 'motif' (motifs and ornaments), 'chords' (harmony)
    const libKind = () => tab === 'harmony' ? 'chords' : tab === 'motifs' ? 'motif' : 'line';
    const KIND_NAME = {line: ['line', 'lines'], motif: ['motif or ornament', 'motifs or ornaments'], chords: ['harmony', 'harmonies']};
    function libraryUI() {
      const sel2 = q('libList'), kind = libKind(), items = library.all().filter(x => x.kind === kind), [one, many] = KIND_NAME[kind];
      sel2.replaceChildren(new Option(items.length ? 'Load a saved ' + one + '…' : 'No saved ' + many + ' yet', ''), ...items.map(x => new Option(x.name + ' · ' + (x.page || ''), x.name)));
    }
    // Save and load in the shared library. A line loaded on a rhythm page keeps only its times.
    function saveItem() {
      const name = q('libName').value.trim(); if (!name) { q('libMsg').textContent = 'Give the item a name.'; return; }
      const kind = libKind();
      library.put({name, kind, page: ctx.key, notes: kind === 'line' ? sortNotes([...line]).map(n => ({t: n.t, p: n.p})) : kind === 'motif' ? sortNotes([...cur()]).map(n => ({t: n.t, p: n.p, amp: n.amp, dur: n.dur})) : chordsSorted().map(c => ({t: c.t, notes: [...c.notes]}))});
      q('libMsg').textContent = 'Saved “' + name + '” in this browser, for every texture page.'; libraryUI();
    }
    function loadItem(name) {
      const kind = libKind(), it = library.all().find(x => x.name === name && x.kind === kind); if (!it) return;
      remember();
      const ok = it.notes.filter(n => Number.isFinite(n.t) && Number.isFinite(n.p));
      if (kind === 'line') { line = ok.map(n => ({t: n.t, p: LINE === 'rhythm' ? 60 : n.p})); sel.clear(); }
      else if (kind === 'motif') { motifs[mi] = ok.map(n => ({t: n.t, p: n.p, amp: Number.isFinite(n.amp) ? n.amp : 64, dur: Number.isFinite(n.dur) ? n.dur : .25})); sel.clear(); motifBar(); }
      else { harmony = it.notes.map(c => ({t: c.t, notes: [...c.notes]})); chord = 0; }
      q('libMsg').textContent = 'Loaded “' + name + '”' + (kind === 'motif' ? ' into ' + ONE + ' ' + (mi + 1) : '') + '.'; changed(); showSel(); showChord();
    }
    let midiTracks = [];
    // MIDI import: read the tracks, then use one of them.
    async function importMidi(file) {
      try {
        midiTracks = readMidi(new Uint8Array(await file.arrayBuffer()));
        if (!midiTracks.length) throw Error('the file has no notes');
        q('midiTrack').replaceChildren(...midiTracks.map((t, i) => new Option(t.name + ' · ' + t.notes.length + ' notes', i))); q('midiBox').hidden = false;
        q('libMsg').textContent = 'MIDI file read: choose a track and “Use track”.';
      } catch (err) { q('libMsg').textContent = 'MIDI import: ' + err.message; }
    }
    // The chosen track becomes a line, a motif or chords, depending on the open tab. The first onset moves to 0.
    function useTrack() {
      const tr = midiTracks[Number(q('midiTrack').value)]; if (!tr) return; remember();
      const t0 = Math.min(...tr.notes.map(n => n.t)), rt = n => Math.round((n.t - t0) * 1000) / 1000;
      if (tab === 'harmony') {   // each distinct onset becomes a chord
        const by = new Map(); for (const n of tr.notes) { const t = rt(n); by.set(t, [...(by.get(t) || []), n.p]); }
        harmony = [...by].map(([t, notes]) => ({t, notes: [...new Set(notes)].sort((a, b) => a - b)})); chord = 0;
      } else if (tab === 'motifs') { motifs[mi] = tr.notes.map(n => ({t: rt(n), p: n.p, amp: n.vel, dur: Math.round(n.dur * 1000) / 1000})); sel.clear(); motifBar(); }
      else { line = tr.notes.map(n => ({t: rt(n), p: LINE === 'rhythm' ? 60 : n.p})); sel.clear(); }
      q('libMsg').textContent = 'Track “' + tr.name + '” loaded (' + tr.notes.length + ' notes, first onset moved to 0 s' + (tab === 'motifs' ? '; velocity → level, note length → length' : '') + ').'; changed(); showSel(); showChord();
    }

    // Help texts for the three forms of the roll.
    const ROLL_HELP = {
      pitch: 'The line' + (MOTIFS === 'ornaments' ? ' to ornament' : ' to decorate') + ' (CDP reads only its times and pitches). Click to add a note, drag to move (Shift-click: add to the nearest chord, or add to the selection), Option-click or Delete to remove, ↑↓ to transpose (Shift: octave), ⌘Z to undo. Click a key to hear it. A ring marks the note CDP ' + (MOTIFS === 'ornaments' ? 'ornaments' : 'decorates') + ' in each chord. Highlighted rows: the harmony at 0 s.',
      rhythm: 'The rhythm: CDP reads only the times of these notes (verified: pitch and length change nothing). Click to add an onset, drag to move it, Option-click or Delete to remove, ⌘Z to undo. After the last onset the rhythm starts again skiptime later.',
      motif: 'The ' + ONE + 's: CDP reads every field, time, pitch, level and length. Click to add a note, drag to move, drag the right end of a bar to change its length (the bar height shows its level), Shift-click to add to the selection, Option-click or Delete to remove, ↑↓ to transpose, ⌘Z to undo. With several ' + ONE + 's CDP picks one at random for each ' + (MOTIFS === 'ornaments' ? 'line note' : 'event') + '.'
    };
    // Changes tab and shows the controls that belong to it.
    function setTab(t) {
      tab = t; sel.clear();
      for (const k of ['line', 'motifs', 'harmony', 'sounds']) { if (q('btn' + k)) q('btn' + k).classList.toggle('active', k === t); }
      for (const k of ['harmony', 'sounds']) if (q('tab' + k)) q('tab' + k).hidden = k !== t;
      if (q('tabroll')) {
        q('tabroll').hidden = !(t === 'line' || t === 'motifs');
        if (!q('tabroll').hidden) { const k = rollKind(); q('rollHelp').textContent = ROLL_HELP[k]; q('motifBar').hidden = k !== 'motif'; q('snapBox').hidden = k === 'rhythm'; q('roll').style.height = k === 'rhythm' ? '110px' : '280px'; q('roll').setAttribute('aria-label', k === 'rhythm' ? 'Rhythm: time across' : (k === 'motif' ? ONE[0].toUpperCase() + ONE.slice(1) : 'Line') + ' roll: time across, pitch up'); motifBar(); showSel(); }
      }
      q('libBox').hidden = t === 'sounds'; libraryUI(); redraw();
    }
    function redraw() { drawDiagram(); drawRoll(); drawChords(); drawKeys(); }

    // Help text of the diagram, for the parts this page has.
    const geoHelp = () => [
      has('minpich') ? 'Events fall between minpich and maxpich (orange band; drag its edges, Shift: no semitone snap), on the harmony’s pitches when a mode uses one (bright dots).' : '',
      has('packing') ? 'The ticks below show the average onset gap (packing) and how far scatter can pull each onset earlier.' : '',
      LINE === 'rhythm' ? 'The ticks below are the rhythm, repeated: after its last onset it starts again skiptime later (dashed lines).' : '',
      LINE === 'pitch' ? 'The line (white) repeats: after its last note it starts again skiptime later (dashed lines).' : '',
      LINE === 'pitch' && has('gppakhi') ? 'The violet boxes show where each decoration can fall: before or after its note, within the decoration’s pitch range. Drag the two small squares on the first note to set the longest gap (gppakhi) and the widest range (gpranghi).' : '',
      GROUPS ? 'Violet bars: how far each group can reach from its onset (most events × longest gap); the thin line: fewest × shortest.' : '',
      MOTIFS === 'motifs' ? 'Violet: the first motif at each onset, at the band’s centre, its times × multlo; the line above it reaches to multhi. MOTIFS places only the first note on the band or the harmony (the rest keeps the motif’s intervals); MOTIFSIN puts every note on the harmony.' : '',
      MOTIFS === 'ornaments' ? 'Violet: the first ornament on each line note, its times × multlo: after the note (starting on it), before it (ending on it), or either at random.' : ''
    ].filter(Boolean).join(' ');
    // Builds the editor and connects its controls.
    function mount(holder) {
      const tabs = (LINE ? '<button id="' + P + 'btnline">' + (LINE === 'rhythm' ? 'Rhythm' : 'Line') + '</button>' : '') + (MOTIFS ? '<button id="' + P + 'btnmotifs">' + (MOTIFS === 'ornaments' ? 'Ornaments' : 'Motifs') + '</button>' : '') + '<button id="' + P + 'btnharmony">Harmony</button><button id="' + P + 'btnsounds">Sounds</button>';

      holder.append(el('style', {text: '.texture .txtabs button.active{background:#ffb178;color:#172e31}.texture #txdiagram{width:100%}.texture #txroll{height:280px;width:100%}.texture #txchords{height:44px;width:100%;cursor:pointer}.texture #txkeys{height:90px;width:100%;cursor:pointer}.texture .txgrip{height:8px;cursor:ns-resize;background:#2b4547;border-radius:4px;margin:2px 0 8px}'}),
        el('div', {class: 'filterbank texture', html:
          '<h3>Geometry</h3><p class="subtle" id="' + P + 'geoHelp"></p>' +
          '<canvas id="' + P + 'diagram" class="canvas" aria-label="Texture geometry: time across, pitch up"></canvas><div class="txgrip" id="' + P + 'grip" title="Drag to resize the diagram; double-click for the default height"></div>' +
          '<div class="mono readout" id="' + P + 'dread" role="status"></div>' +
          '<div class="controls txtabs">' + tabs + '</div>' +
          (LINE || MOTIFS ? '<div id="' + P + 'tabroll"><p class="subtle" id="' + P + 'rollHelp"></p>' +
            '<div class="controls" id="' + P + 'motifBar"><select id="' + P + 'motifSel" aria-label="' + ONE + ' shown"></select><button id="' + P + 'motifAdd">New ' + ONE + '</button><button id="' + P + 'motifCopy">Duplicate</button><button id="' + P + 'motifDel">Delete ' + ONE + '</button></div>' +
            '<div class="controls"><label id="' + P + 'snapBox">Pitch snap <select id="' + P + 'snap"><option value="semitone">Semitone</option><option value="quarter">Quarter tone</option><option value="free">Off (cents)</option></select></label>' +
            '<label>Time grid <select id="' + P + 'grid"><option value="0">Off</option><option value="0.01">10 ms</option><option value="0.05">50 ms</option><option value="0.1">100 ms</option><option value="0.25">250 ms</option><option value="0.5">500 ms</option></select></label>' +
            '<label>Time (s) <input id="' + P + 'selT" type="number" step="any" min="0" style="width:7em"></label><label id="' + P + 'selPbox">Pitch <input id="' + P + 'selP" type="text" size="8" title="C4, Eb3, F#5, C4+50 or a MIDI number"></label>' +
            '<label id="' + P + 'selDbox">Length (s) <input id="' + P + 'selD" type="number" step="any" min="0.001" style="width:6em"></label><label id="' + P + 'selAbox">Level <input id="' + P + 'selA" type="number" step="1" min="0" max="127" style="width:4.5em" title="MIDI level 0–127"></label>' +
            '<button id="' + P + 'selDel">Delete</button><button id="' + P + 'clear">Clear line</button><span class="subtle" id="' + P + 'lineInfo"></span></div>' +
            '<canvas id="' + P + 'roll" class="canvas" aria-label="Line roll: time across, pitch up"></canvas><div class="mono readout" id="' + P + 'rread"></div></div>' : '') +
          '<div id="' + P + 'tabharmony"><p class="subtle" id="' + P + 'harmonyNone">Mode 5 uses no harmony. Choose mode 1–4 to place events on a harmonic field or set.</p><div id="' + P + 'harmonyBox">' +
            '<p class="subtle" id="' + P + 'harmonyKind"></p>' +
            '<div id="' + P + 'chordStrip"><p class="subtle">Changing harmony: each chord holds from its time to the next one. Click a chord to edit it, drag it to move it in time (time grid of the roll), double-click an empty place to add a chord there (a copy of the chord in force).</p><canvas id="' + P + 'chords" class="canvas" aria-label="Chords over time"></canvas>' +
            '<div class="controls"><label>Chord time (s) <input id="' + P + 'chordT" type="number" step="any" min="0" style="width:7em"></label><button id="' + P + 'chordAdd">Add chord (copy) after the last</button><button id="' + P + 'chordDel">Delete chord</button></div></div>' +
            '<canvas id="' + P + 'keys" class="canvas" aria-label="Keyboard: click to toggle a pitch"></canvas>' +
            '<div class="controls"><label>Pitches <input id="' + P + 'chordText" type="text" size="44" title="Names or MIDI numbers: C4 Eb4 G4 Bb4, 60 63.5 67, C4+50"></label><button id="' + P + 'chordClear">Clear chord</button><span class="subtle">Click keys to toggle; type names or MIDI numbers for quarter tones and cents.</span></div></div></div>' +
          '<div id="' + P + 'tabsounds"><p class="subtle">CDP plays each sound transposed from its assumed pitch to the event’s pitch (line 1 of the notedata file). Load and order the sounds with the file controls at the top of the page.</p><div id="' + P + 'sounds"></div></div>' +
          '<div id="' + P + 'libBox"><div class="controls"><label>Name <input id="' + P + 'libName" type="text" size="18"></label><button id="' + P + 'libSave">Save in the library</button><select id="' + P + 'libList" aria-label="Saved items"></select><button id="' + P + 'libDrop">Remove from the library</button>' +
            '<label>Import MIDI file <input id="' + P + 'midi" type="file" accept=".mid,.midi,audio/midi"></label><span id="' + P + 'midiBox" hidden><select id="' + P + 'midiTrack"></select><button id="' + P + 'midiUse">Use track</button></span></div><div class="subtle" id="' + P + 'libMsg" role="status"></div></div>'}));
      if (LINE) q('btnline').onclick = () => setTab('line');
      if (MOTIFS) q('btnmotifs').onclick = () => setTab('motifs');
      q('btnharmony').onclick = () => setTab('harmony'); q('btnsounds').onclick = () => setTab('sounds');
      wireDiagram(q('diagram'));
      q('diagram').style.height = diagramH + 'px';
      { const g = q('grip'); let y0 = 0, h0 = 0;
        g.onpointerdown = e => { y0 = e.clientY; h0 = diagramH; g.setPointerCapture(e.pointerId); };
        g.onpointermove = e => { if (!g.hasPointerCapture(e.pointerId)) return; diagramH = clamp(h0 + e.clientY - y0, 160, 1000); q('diagram').style.height = diagramH + 'px'; drawDiagram(); };
        g.ondblclick = () => { diagramH = 300; q('diagram').style.height = '300px'; drawDiagram(); }; }
      if (LINE || MOTIFS) {
        wireRoll(q('roll'));
        q('snap').value = snap; q('grid').value = String(grid);
        q('snap').onchange = e => { snap = e.target.value; }; q('grid').onchange = e => { grid = Number(e.target.value); };
        q('selT').onchange = () => { const n = [...sel][0], v = q('selT').valueAsNumber; if (!n || !(v >= 0)) return; remember(); n.t = v; changed(); };
        q('selP').onchange = () => { const n = [...sel][0], v = parsePitch(q('selP').value); if (!n || !(v >= 1 && v <= 127)) { showSel(); return; } remember(); n.p = v; changed(); showSel(); };
        q('selD').onchange = () => { const n = [...sel][0], v = q('selD').valueAsNumber; if (!n || !(v > 0)) { showSel(); return; } remember(); n.dur = v; changed(); showSel(); };
        q('selA').onchange = () => { const n = [...sel][0], v = q('selA').valueAsNumber; if (!n || !(v >= 0 && v <= 127)) { showSel(); return; } remember(); n.amp = v; changed(); showSel(); };
        q('selDel').onclick = () => { remember(); setCur(cur().filter(m => !sel.has(m))); sel.clear(); changed(); showSel(); };
        q('clear').onclick = () => { remember(); setCur([]); sel.clear(); changed(); showSel(); };
        if (MOTIFS) {
          q('motifSel').onchange = e => { mi = Number(e.target.value); sel.clear(); showSel(); drawRoll(); };
          q('motifAdd').onclick = () => { remember(); motifs.push([{t: 0, p: 60, amp: 64, dur: .25}]); mi = motifs.length - 1; sel.clear(); changed(); motifBar(); showSel(); };
          q('motifCopy').onclick = () => { remember(); motifs.push(cur().map(n => ({...n}))); mi = motifs.length - 1; sel.clear(); changed(); motifBar(); showSel(); };
          q('motifDel').onclick = () => { if (motifs.length < 2) return; remember(); motifs.splice(mi, 1); mi = Math.max(0, mi - 1); sel.clear(); changed(); motifBar(); showSel(); };
        }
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
      // The playback cursor in the diagram follows the result player.
      { const out = document.getElementById('outAudio'); let raf = 0, last = 0;
        const tick = ts => { if (out.paused) { playT = null; drawDiagram(); raf = 0; return; } if (ts - last > 33) { playT = out.currentTime; drawDiagram(); last = ts; } raf = requestAnimationFrame(tick); };
        out?.addEventListener('play', () => { if (!raf) raf = requestAnimationFrame(tick); }); }
      new ResizeObserver(() => redraw()).observe(q('diagram'));
      setTab(tab); showSel(); showChord(); showSounds();
    }
    function update() { if (!q('diagram')) return; q('geoHelp').textContent = geoHelp() + ' Teal lines: the harmonic field or set. This is a diagram of the rules, not of the random events.'; showChord(); showSel(); redraw(); }

    // First reason why CDP would refuse the notedata, or ''.
    function problem() {
      const n = bankCount(), m = mode(), LN = LINE === 'rhythm' ? 'rhythm (Rhythm tab)' : 'line (Line tab)';
      if (LINE && !line.length) return 'Write at least one note in the ' + LN + '.';
      if (MOTIFS && motifs.some(x => !x.length)) return 'Every ' + ONE + ' needs at least one note (' + (MOTIFS === 'ornaments' ? 'Ornaments' : 'Motifs') + ' tab).';
      if (MOTIFS && motifs.some(x => x.some(o => !(o.dur > 0)))) return 'Every ' + ONE + ' note needs a length above 0.';
      if (m.none && opts.noMode5) { const msg = typeof opts.noMode5 === 'function' ? opts.noMode5(S) : opts.noMode5; if (msg) return msg; }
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
    // Reads a pasted notedata file; the number of lists must fit the mode.
    function loadText(name, value) {
      if (name !== PATH) return undefined;
      const d = parse(value), m = mode(), want = (LINE ? 1 : 0) + (m.none ? 0 : 1) + (MOTIFS ? 1 : 0);
      if (d.lists.length < want || (!MOTIFS && d.lists.length > want)) throw Error('this mode needs ' + (MOTIFS ? 'at least ' : '') + want + ' note list' + (want > 1 ? 's' : '') + ' (' + [LINE && 'the ' + (LINE === 'rhythm' ? 'rhythm' : 'line'), !m.none && 'the harmony', MOTIFS && 'one or more ' + ONE + 's'].filter(Boolean).join(', then ') + '); the file has ' + d.lists.length);
      remember(); refs = d.pitches.slice();
      let k = 0;
      if (LINE) line = d.lists[k++].map(x => ({t: x.t, p: x.p}));
      if (!m.none) { const by = new Map(); for (const x of d.lists[k++]) by.set(m.changing ? x.t : 0, [...(by.get(m.changing ? x.t : 0) || []), x.p]); harmony = [...by].map(([t, notes]) => ({t, notes: notes.sort((a, b) => a - b)})); chord = 0; }
      if (MOTIFS) { motifs = d.lists.slice(k).map(l => l.map(x => ({t: x.t, p: x.p, amp: x.amp, dur: x.dur}))); mi = 0; motifBar(); }
      sel.clear(); showSounds(); showSel(); showChord();
      return d.pitches.length + ' sound pitch' + (d.pitches.length > 1 ? 'es' : '') + (LINE ? ', ' + line.length + (LINE === 'rhythm' ? ' rhythm onsets' : ' line notes') : '') + (m.none ? '' : ', ' + harmony.length + ' chord' + (harmony.length > 1 ? 's' : '')) + (MOTIFS ? ', ' + motifs.length + ' ' + ONE + (motifs.length > 1 ? 's' : '') : '');
    }
    // Presets. On loading, each part is checked separately and an invalid part is left as it was.
    const save = () => ({texture: {refs: [...refs], line: line.map(n => ({t: n.t, p: n.p})), motifs: motifs.map(l => l.map(n => ({t: n.t, p: n.p, amp: n.amp, dur: n.dur}))), harmony: harmony.map(c => ({t: c.t, notes: [...c.notes]})), snap, grid, diagramH, tab}});
    function restore(p) {
      const t = p.texture; if (!t) return;
      if (Array.isArray(t.refs) && t.refs.every(Number.isFinite)) refs = t.refs.slice();
      if (LINE && validNotes(t.line)) line = t.line.map(n => ({t: n.t, p: n.p}));
      if (MOTIFS && Array.isArray(t.motifs) && t.motifs.length && t.motifs.every(l => validNotes(l) && l.every(n => Number.isFinite(n.amp) && Number.isFinite(n.dur)))) { motifs = t.motifs.map(l => l.map(n => ({t: n.t, p: n.p, amp: n.amp, dur: n.dur}))); mi = 0; }
      if (Array.isArray(t.harmony) && t.harmony.length && t.harmony.every(c => Number.isFinite(c?.t) && Array.isArray(c.notes) && c.notes.every(Number.isFinite))) harmony = t.harmony.map(c => ({t: c.t, notes: [...c.notes]}));
      if (['semitone', 'quarter', 'free'].includes(t.snap)) snap = t.snap;
      if ([0, .01, .05, .1, .25, .5].includes(t.grid)) grid = t.grid;
      if (Number.isFinite(t.diagramH)) diagramH = clamp(t.diagramH, 160, 1000);
      chord = 0; sel.clear();
      const okTab = x => x === 'harmony' || x === 'sounds' || (x === 'line' && LINE) || (x === 'motifs' && MOTIFS);
      if (q('diagram')) { q('diagram').style.height = diagramH + 'px'; if (q('snap')) { q('snap').value = snap; q('grid').value = String(grid); } if (okTab(t.tab)) setTab(t.tab); motifBar(); showSounds(); }
    }
    // Interface: page methods, hooks that keep the assumed pitches with their sounds when the bank changes, and
    // access for the tests.
    return {mount, update, problem, argument, loadText, save, restore,
      slotChange: () => { pitchesLine(); showSounds(); },
      bankMove: (i, j) => { pitchesLine(); [refs[i], refs[j]] = [refs[j], refs[i]]; },
      bankDrop: i => { refs.splice(i, 1); },
      get text() { return text(); }, get line() { return line; }, set line(v) { line = v; }, get harmony() { return harmony; }, set harmony(v) { harmony = v; },
      get motifs() { return motifs; }, set motifs(v) { motifs = v; mi = 0; motifBar(); }, get motif() { return mi; }, set motif(v) { mi = v; motifBar(); showSel(); drawRoll(); },
      get refs() { return refs; }, period, decorBoxes, setTab, rollXY: (t, p) => rview ? {x: rview.X(t), y: rview.Y(p), px: rview.X(.1) - rview.X(0)} : null};
  };
})();
