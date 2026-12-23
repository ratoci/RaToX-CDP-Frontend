// Mixfile editor (maquette) · loaded only by the mixfile pages, after cdp-lib.js (owner decision 2026-12-20,
// archive/working-papers/design-notes/mixfile-editor-design.md). Two parts:
//
// CDP.mixfile: parse and write CDP mixfiles line by line, keeping the exact text of every line that is not edited.
//   parse(text, format) -> doc {format: 'standard' | 'multichannel', outChans, eol, finalEol, items: [item]}
//   item {id, raw, kind: 'entry' | 'muted' | 'comment' | 'blank' | 'header' | 'bad', prefix, body, entry, error}
//   entry {name, time, chans, words, strips: [{ch, level, levelW, pan, panW, out, routeW}]}
//   write(doc) -> text. A document that is parsed and written without edits gives the same text.
//   Standard (SUBMIX): name time chans level [pan] | name time 2 llevel lpan rlevel rpan; levels as gain or dB,
//   pans as numbers or L/C/R (CDP reads only the first letter). Multichannel (NEWMIX MULTICHAN): a first line with the
//   output channel count (1–64), then name time chans in:out level … A line starting with ';' is a comment; a comment
//   that reads as an entry is a muted line (Sound Loom QikEdit mutes a line this way).
//
// CDP.modules.maquette (interface module): maquette (blocks placed in time; y views Pan / Level / Free for
//   standard mixfiles, Space / Level / Free for multichannel ones; time and height zoom), tables of the mixfile lines and
//   the sounds below it (a click selects and brings blocks forward), line inspector, editable mixfile text, Test and
//   Get level. opts: {format: 'standard' | 'multichannel', path: staged mixfile path (default '/mixfile.mix'),
//   gainField: id of the page's attenuation field (Get level writes its suggestion there), program: CDP program for
//   Test and Get level ('submix')}. The module supplies inputFiles() (each sound under its CDP name), argument(tables)
//   (the mixfile, '@module:maquette' in argv), stagedPaths(), duration(), problem(), save()/restore() and rendered().
//   Standard mixfile pages may set role: 'edit' (default), 'list' (ordered sounds, no input mixfile) or 'none'
//   (no input). role may also be a function of (state, mode). In list role, argument() returns bare sound names
//   in order; orderedNames() and reorderSound(name, index) expose that order. lines: true links selection of
//   active blocks to the start/end line fields (one-based, ignoring comments and muted lines); lineFields
//   overrides their ids. output: true reads the mixfile returned by Render; showOutput(text, name) can also
//   be called explicitly. The output layer, dropped lines, Save, ZIP and the SUBMIX MIX handoff are read-only.
//   Open in SUBMIX MIX hands over the output mixfile together with its sounds (mixPackage / receivePackage below).
//   inspectButtons: false hides the pilot's inline Test/Get level tools (the page itself runs the inspection).
//   clipReport: true draws CDP GETLEVEL's reported clipping times on the ruler in red in modes 2–3;
//   clippingTimes() returns the raw reported times. It does not infer a corrected timeline from engine output.
//   listFile: '/list.txt' writes the ordered names to a data file instead of passing them as separate arguments.
//   searchTimes: true adds optional native SYNCATTACK search bounds per sound (setSearchTimes(name, start, end)).
//   gridMarkers(ctx) returns [{time, used}] for display on the ruler; markers extend the fitted time range.
//   lines can be a function of (state, mode) for mode-dependent line ranges. lineTarget(state, mode)
//   returns a field id for a single active-line selector (SPACEWARP 8).
//   panCurve: lane id overlays the existing Type 1 curve in Pan view; panBand(state, mode) returns [lo, hi].
//   replacement(state, mode) enables selection of a loaded sound for SHUFFLE 7; argument(tables, 'replacement')
//   supplies its bare name and staged() includes its bytes. The selected name is saved in the preset.
//   extraSounds: 'append' (ADDTOMIX) or 'model' (MODEL) enables an independent ordered sound list. Load
//   files into that list or queue loaded sounds; repeated names are allowed. MODEL shows assignments in the
//   active line table and validates count/channels. argument(tables, 'extras') returns bare names in order.
//   extraNames(), queueExtra(name), moveExtra(from, to), removeExtra(index) expose the list; presets store names.
(() => {
  const {el, clamp, fmt, download, zipFiles, parseWave, surface, cdpNumber} = CDP.util;

  // ------------------------------------------------------------ CDP.mixfile
  const DB = /(dB|DB|db)$/;
  const NUM = /^[+-]?(\d+\.?\d*|\.\d+)$/;
  // check_left_level / get_leveldb (CDP8 tklib1.c, setupmix.c): dB clamped to ±96, 0 dB = 1.
  // Level word to gain; NaN when CDP cannot read it.
  function levelOf(word) {
    if (DB.test(word)) { const s = word.slice(0, -2); if (!NUM.test(s)) return NaN; const v = clamp(Number(s), -96, 96); return v === 0 ? 1 : 10 ** (v / 20); }
    return NUM.test(word) ? Number(word) : NaN;
  }
  // check_left_pan / check_right_pan read the first letter: L = −1, R = 1, C = 0 (left) but 0.5 (right channel: SUBMIX-011).
  function panOf(word, right) {
    const c = word[0];
    if (c === 'L') return -1; if (c === 'R') return 1; if (c === 'C') return right ? .5 : 0;
    return NUM.test(word) ? Number(word) : NaN;
  }
  const isPanWord = w => /^[LCR]/.test(w);
  // Words and the spaces between them, so that a line can be written back with its spacing.
  function tokens(body) { const parts = body.split(/(\s+)/); return parts; }   // words at even indices (index 0 may be '')
  function wordsOf(body) { return body.trim() ? body.trim().split(/\s+/) : []; }
  // Checks and reads one standard line; returns {entry} or {error}.
  function standardEntry(w) {
    const n = w.length;
    if (![4, 5, 7].includes(n)) return {error: 'a standard mixfile line has 4, 5 or 7 words (name time chans level [pan] or name time 2 level pan level pan), this one has ' + n};
    if (!NUM.test(w[1]) || Number(w[1]) < 0) return {error: 'the entry time “' + w[1] + '” is not a time in seconds'};
    if (!/^\d+$/.test(w[2])) return {error: 'the channel count “' + w[2] + '” is not a whole number'};
    const chans = Number(w[2]);
    if (chans !== 1 && chans !== 2) return {error: 'SUBMIX mixes mono and stereo sounds only (channel count ' + chans + ')'};
    if (n === 5 && chans !== 1) return {error: 'a line with one level and one pan is for a mono sound'};
    if (n === 7 && chans !== 2) return {error: 'a line with two levels and two pans is for a stereo sound'};
    // One strip per channel of the sound. levelW and panW are the word positions, used when the editor changes a
    // value.
    const strips = n === 4 ? (chans === 1 ? [{ch: 0, levelW: 3, panW: null, pan: 0}] : [{ch: 0, levelW: 3, panW: null, pan: -1}, {ch: 1, levelW: 3, panW: null, pan: 1}])
      : n === 5 ? [{ch: 0, levelW: 3, panW: 4}] : [{ch: 0, levelW: 3, panW: 4}, {ch: 1, levelW: 5, panW: 6, right: true}];
    for (const s of strips) {
      s.level = levelOf(w[s.levelW]);
      if (!Number.isFinite(s.level)) return {error: 'the level “' + w[s.levelW] + '” is not a gain or a dB value'};
      if (s.level < 0) return {error: 'SUBMIX refuses a negative level (' + w[s.levelW] + ')'};
      if (s.panW !== null) { s.pan = panOf(w[s.panW], s.right); if (!Number.isFinite(s.pan)) return {error: 'the pan “' + w[s.panW] + '” is not a number or L, C, R'}; }
    }
    return {entry: {name: w[0], time: Number(w[1]), chans, words: w, strips}};
  }
  // The same for a multichannel line: one strip per route in:out.
  function multiEntry(w, outChans) {
    const n = w.length;
    if (n < 5 || (n - 3) % 2) return {error: 'a multichannel line is name time chans, then pairs in:out level'};
    if (!NUM.test(w[1]) || Number(w[1]) < 0) return {error: 'the entry time “' + w[1] + '” is not a time in seconds'};
    if (!/^\d+$/.test(w[2]) || Number(w[2]) < 1 || Number(w[2]) > 64) return {error: 'the channel count “' + w[2] + '” is not 1–64'};
    const chans = Number(w[2]), strips = [];
    for (let k = 3; k < n; k += 2) {
      const m = w[k].match(/^(\d+):(\d+)$/);
      if (!m) return {error: '“' + w[k] + '” is not a route in:out'};
      const ch = Number(m[1]) - 1, out = Number(m[2]), level = levelOf(w[k + 1]);
      if (ch < 0 || ch >= chans) return {error: 'route ' + w[k] + ' uses input channel ' + (ch + 1) + ', the sound has ' + chans};
      if (out < 1 || out > outChans) return {error: 'route ' + w[k] + ' goes to output ' + out + ', the mixfile has ' + outChans};
      if (!Number.isFinite(level)) return {error: 'the level “' + w[k + 1] + '” is not a gain or a dB value'};
      if (level < 0) return {error: 'newmix refuses a negative level (' + w[k + 1] + ')'};
      strips.push({ch, out, level, levelW: k + 1, routeW: k});
    }
    return {entry: {name: w[0], time: Number(w[1]), chans, words: w, strips}};
  }
  let nextId = 1;
  // Classifies one line. A comment that reads as a complete entry is a muted line.
  function parseItem(raw, format, outChans) {
    const item = {id: nextId++, raw, prefix: '', body: raw, kind: 'blank'};
    const t = raw.trim();
    if (!t) return item;
    if (t.startsWith(';')) {
      const i = raw.indexOf(';'), rest = raw.slice(i + 1);
      const r = wordsOf(rest).length >= 4 ? (format === 'multichannel' ? multiEntry(wordsOf(rest), outChans) : standardEntry(wordsOf(rest))) : {};
      if (r.entry) return Object.assign(item, {kind: 'muted', prefix: raw.slice(0, i + 1), body: rest, entry: r.entry});
      return Object.assign(item, {kind: 'comment'});
    }
    const r = format === 'multichannel' ? multiEntry(wordsOf(raw), outChans) : standardEntry(wordsOf(raw));
    return r.entry ? Object.assign(item, {kind: 'entry', entry: r.entry}) : Object.assign(item, {kind: 'bad', error: r.error});
  }
  // Reads a whole mixfile. Every line becomes an item, also the ones with an error.
  function parse(text, format = 'standard') {
    const eol = /\r\n/.test(text) ? '\r\n' : '\n', lines = text.split(/\r?\n/), finalEol = lines.length > 1 && lines.at(-1) === '';
    if (finalEol) lines.pop();
    const doc = {format, outChans: 0, eol, finalEol, items: [], headerError: ''};
    let header = format !== 'multichannel';
    for (const raw of lines) {
      if (!header && raw.trim() && !raw.trim().startsWith(';')) {
        header = true;
        const item = {id: nextId++, raw, prefix: '', body: raw, kind: 'header'};
        if (/^\d+$/.test(raw.trim()) && +raw.trim() >= 1 && +raw.trim() <= 64) doc.outChans = +raw.trim();
        else Object.assign(item, {kind: 'bad', error: 'the first line of a multichannel mixfile is the output channel count (1–64)'});
        doc.items.push(item); continue;
      }
      if (format === 'standard' && !doc.items.some(i => i.kind === 'entry' || i.kind === 'bad') && /^\s*\d+\s*$/.test(raw)) {
        doc.items.push({id: nextId++, raw, prefix: '', body: raw, kind: 'bad', error: 'this is a multichannel mixfile (first line: the output channel count). SUBMIX refuses it; open it in NEWMIX MULTICHAN'});
        continue;
      }
      doc.items.push(parseItem(raw, format, doc.outChans));
    }
    return doc;
  }
  const write = doc => doc.items.map(i => i.raw).join(doc.eol) + (doc.finalEol || !doc.items.length ? doc.eol : '');
  // Replace word k of an item's body (or append when k is the word count), keeping every separator.
  function setWords(item, changes) {
    const parts = tokens(item.body), idx = [];
    parts.forEach((p, i) => { if (p && !/^\s+$/.test(p)) idx.push(i); });
    for (const [k, word] of changes) {
      if (k < idx.length) parts[idx[k]] = word;
      else { parts.push(' ', word); idx.push(parts.length - 1); }
    }
    item.body = parts.join(''); item.raw = item.prefix + item.body;
  }
  // Numbers written by the editor: decimal, no exponent (CDP reads no exponent), trailing zeros removed.
  const num = (v, places) => { const s = cdpNumber(Number(v.toFixed(places))); return s === '-0' ? '0' : s; };
  // Writes a level in the form the line already uses (gain or dB); panWord does the same for L, C, R and numbers.
  function levelWord(gain, old) {
    if (old && DB.test(old)) return (gain <= 0 ? '-96' : num(20 * Math.log10(gain), 2)) + old.slice(-2);
    return num(gain, 4);
  }
  function panWord(pan, old, right) {
    if (old && isPanWord(old)) { if (pan === -1) return 'L'; if (pan === 1) return 'R'; if (pan === 0 && !right) return 'C'; }
    return num(pan, 4);
  }
  CDP.mixfile = {parse, write, parseItem, setWords, levelOf, panOf, levelWord, panWord, num};

  // ------------------------------------------------------------ helpers
  // A sound's name in the mixfile: one word CDP can read (printable ASCII, no path), ending in .wav.
  function cdpName(name) {
    const stem = name.replace(/\.[^.]*$/, '').replace(/[^A-Za-z0-9_.()+-]+/g, '_').replace(/^_+|_+$/g, '') || 'sound';
    return stem + '.wav';
  }
  const RESERVED = /^out(_\d+)?\.wav$/i;
  // A fixed colour per sound name, so that a sound has the same colour on every line.
  const PALETTE = ['#5f9a82', '#7d93bd', '#c08f5d', '#9f80bd', '#b8a65a', '#5aa6b8', '#bd7380', '#86a85a'];
  const colourOf = name => { let h = 0; for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0; return PALETTE[h % PALETTE.length]; };
  const dbOf = g => g > 0 ? 20 * Math.log10(g) : -Infinity;
  // A small spectrogram for a block (display only): 256 columns, Hann-windowed 512-point FFT, log frequency, 80 dB range.
  function spectrogram(samples) {
    const W = 256, H = 64, N = 512, canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
    const g = canvas.getContext('2d'), im = g.createImageData(W, H), re = new Float64Array(N), imag = new Float64Array(N);
    const win = Float64Array.from({length: N}, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / (N - 1)));
    for (let x = 0; x < W; x++) {
      const at = Math.round(x / (W - 1) * Math.max(0, samples.length - 1)) - N / 2;
      for (let i = 0, j = 0; i < N; i++) {
        re[j] = (samples[at + i] || 0) * win[i]; imag[j] = 0;
        let bit = N >> 1; while (bit && (j & bit)) { j ^= bit; bit >>= 1; } j ^= bit;
      }
      for (let len = 2; len <= N; len *= 2) {
        const th = -2 * Math.PI / len, cr = Math.cos(th), ci = Math.sin(th);
        for (let st = 0; st < N; st += len) {
          let wr = 1, wi = 0;
          for (let j = st; j < st + len / 2; j++) {
            const k = j + len / 2, r = wr * re[k] - wi * imag[k], q = wr * imag[k] + wi * re[k];
            re[k] = re[j] - r; imag[k] = imag[j] - q; re[j] += r; imag[j] += q;
            const t = wr * cr - wi * ci; wi = wi * cr + wr * ci; wr = t;
          }
        }
      }
      for (let y = 0; y < H; y++) {
        const k = Math.max(1, Math.round((N / 2) ** (1 - y / (H - 1)))), amp = Math.hypot(re[k], imag[k]) * 4 / N;
        const v = clamp((20 * Math.log10(amp + 1e-10) + 80) / 80, 0, 1), i = 4 * (x + y * W);
        im.data[i] = 18 + 225 * v; im.data[i + 1] = 38 + 166 * v; im.data[i + 2] = 42 + 78 * v; im.data[i + 3] = 255;
      }
    }
    g.putImageData(im, 0, 0); return canvas;
  }
  // Style of the editor, added to the page when the module is mounted.
  const CSS = `main:has(.maquette){max-width:1440px}
.maquette h3{font:600 14px system-ui,sans-serif;margin:10px 0 4px}.maquette .controls{flex-wrap:wrap}
.mq-lists{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,460px),1fr));gap:10px;align-items:start;margin:6px 0}
.mq-list{max-height:260px;overflow:auto;border:1px solid var(--line);border-radius:4px;background:var(--panel)}
.mq-list table{width:100%;border-collapse:collapse;font:12px ui-monospace,monospace}.mq-list caption{text-align:left;font:600 13px system-ui,sans-serif;padding:4px 6px}
.mq-list th{text-align:left;font-weight:600;color:var(--d-muted,#5b6b66);padding:2px 6px;border-bottom:1px solid var(--line);position:sticky;top:0;background:var(--panel)}
.mq-list td{padding:2px 6px;white-space:nowrap}.mq-list td.name{white-space:normal;overflow-wrap:anywhere;min-width:8em}.mq-list tbody tr{cursor:pointer}.mq-list tbody tr:hover{background:var(--soft)}
.mq-list tr.on{background:var(--d-hot,#ffe3cc)}.mq-list tr.muted td{color:var(--d-faint,#8a958f)}.mq-list tr.missing td{color:var(--orange)}.mq-list button{font-size:11px;padding:0 5px}.mq-list .empty{padding:6px;color:var(--d-muted,#5b6b66)}
.mq-canvas{display:block;width:100%;height:var(--mq-h,320px);background:#172e31;touch-action:none;cursor:default;border-radius:3px}
.mq-canvas:focus-visible{outline:2px solid var(--blue)}
#mqGrip{height:9px;margin:2px 0;cursor:ns-resize;touch-action:none;background:linear-gradient(var(--line),var(--line)) center/36px 3px no-repeat;border-radius:3px}#mqGrip:hover,#mqGrip:focus-visible{background-color:var(--sel);outline:none}
.mq-lists.mq-lists3{grid-template-columns:minmax(0,1fr) minmax(0,1.15fr) 380px;align-items:stretch}.mq-lists3 .mq-list{max-height:none;height:338px}.mq-speakerbox{border:1px solid var(--line);border-radius:4px;background:var(--panel);padding:4px}
.mq-speakers{display:block;width:100%;height:300px;touch-action:none;cursor:pointer}.mq-in{font-size:13px;display:flex;gap:8px;flex-wrap:wrap;min-height:1.4em}#mqOuts{width:4em}
@media (max-width:1000px){.mq-lists.mq-lists3{grid-template-columns:minmax(0,1fr) 380px}.mq-lists3 .mq-list:nth-child(2){grid-column:1/-1;height:auto;max-height:260px}}
@media (max-width:640px){.mq-lists.mq-lists3{grid-template-columns:1fr}.mq-lists3 .mq-list{height:auto;max-height:260px}}
.mq-status{font:12px ui-monospace,monospace;min-height:1.4em;margin:2px 0}
.mq-inspector{font-size:13px;margin:4px 0;padding:6px 8px;border:1px solid var(--line);border-radius:4px;background:var(--panel)}.mq-inspector input[type=text]{width:7em;font:12px ui-monospace,monospace}
.mq-inspector .row{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:2px 0}
.mq-text textarea{width:100%;box-sizing:border-box;font:12px/1.45 ui-monospace,monospace;background:var(--field);border:1px solid var(--d-line,#cfd5c8);padding:6px;resize:vertical}
.mq-errors{font-size:12px;color:var(--orange);white-space:pre-wrap}.mq-check{white-space:pre-wrap;font:12px ui-monospace,monospace;background:var(--soft);padding:4px 8px;margin:4px 0}
.maquette [hidden]{display:none!important}.mq-list tr.in-range{box-shadow:inset 3px 0 #5f9a82}.mq-list tr.mq-drop{outline:2px solid #5f9a82;outline-offset:-2px}
.mq-output{margin-top:12px;border-top:1px solid var(--line);padding-top:6px}.mq-output textarea{background:var(--d-panel,#f5f7f1)}.mq-dropped{white-space:pre-wrap;font:12px ui-monospace,monospace;color:var(--d-warm,#76533e)}
.maquette.mq-full{position:fixed;inset:0;z-index:50;background:var(--paper);padding:10px 16px;overflow:auto}.maquette.mq-full .mq-canvas{height:calc(100vh - 160px)}`;

  // ------------------------------------------------------------ MODULE: maquette
  CDP.modules.maquette = function (ctx, opts = {}) {
    const FORMAT = opts.format || 'standard', MULTI = FORMAT === 'multichannel', PATH = opts.path || '/mixfile.mix';
    const SHOW = opts.role === 'create';   // MULTIMIX CREATE: CDP writes the mixfile from the ordered sounds; the maquette shows it, read-only
    const role = () => (typeof opts.role === 'function' ? opts.role(ctx.state, ctx.mode) : opts.role) || 'edit';
    const isList = () => role() === 'list', isEdit = () => SHOW || role() === 'edit';   // SHOW displays the document like an editor; its own guards keep it read-only
    const lineFields = opts.lineFields || ['start', 'end'];
    const lineRangeOn = () => typeof opts.lines === 'function' ? opts.lines(ctx.state, ctx.mode) : !!opts.lines;
    const targetField = () => opts.lineTarget?.(ctx.state, ctx.mode);
    const replacementOn = () => !!opts.replacement?.(ctx.state, ctx.mode);
    let replacementName = '', lastReplacementOn;
    const extrasOn = !MULTI && ['append', 'model'].includes(opts.extraSounds);
    const modelExtras = extrasOn && opts.extraSounds === 'model';
    let extras = [], extrasList;
    const VIEWS = MULTI ? [['space', 'Space'], ['level', 'Level'], ['free', 'Free']] : [['pan', 'Pan'], ['level', 'Level'], ['free', 'Free']];
    // State of the editor: the document, the loaded sounds, the selection and the views. The document text is the
    // only thing sent to CDP.
    let doc = parse(MULTI ? '8\n' : '', FORMAT);
    const searchTimes = new Map();   // optional search bounds by CDP name, independent of list order
    let lastGrid = null;
    const sounds = new Map();   // CDP name -> {name, file, bytes, wav, rate, chans, d, peaks, spec}
    const sel = new Set();      // selected item ids
    const free = new Map();     // item id -> y (0–1) in the Free view
    const undo = [], redo = [];
    const order = [];          // MULTIMIX CREATE: the sounds as CDP receives them, in order (names may repeat)
    const raised = new Map();   // item id -> rank: a block brought forward stays in front (display only)
    let view = VIEWS[0][0], content = 'wave', height = 320, zoom = null, yzoom = null, raiseN = 0, dragEnd = null, playOffset = 0, playing = 0, drag = null, hits = [], lastCheck = '';
    let routeIn = 0, speakerHits = [], speakerDrag = null, speakerCanvas, speakerBox, inBox;
    let outsInput, canvas, wrap, lineList, soundList, status, inspector, textArea, errors, checkBox, mixName, viewBox, contentSel, gridSel, edgeSnap, panSnap, expandBtn, player;
    let outputDoc = null, outputText = '', outputName = 'output.mix', outputPanel, outputArea, outputLegend, droppedBox, outputMsg, lastRole;
    let clips = [], clipSummary, clipEnd = 0, clipReady = false, clipMode = null, clipSettings = null;
    const showClips = () => opts.clipReport && clipReady && ctx.mode === clipMode &&
      ctx.state.start === clipSettings?.[0] && ctx.state.end === clipSettings?.[1];

    // ---------------- model
    // Lines, and what is known about their sounds.
    const entries = () => doc.items.filter(i => i.kind === 'entry' || i.kind === 'muted');
    const active = () => doc.items.filter(i => i.kind === 'entry');
    const byId = id => doc.items.find(i => i.id === id);
    const soundOf = item => sounds.get(item.entry.name);
    const lengthOf = item => soundOf(item)?.d ?? null;
    function duration() {
      let end = 0;
      for (const i of active()) { const d = lengthOf(i); end = Math.max(end, i.entry.time + (d ?? 0)); }
      return end;
    }
    const firstEntry = () => { const a = active(); return a.length ? Math.min(...a.map(i => i.entry.time)) : 0; };
    // Number of output channels, by CDP's own rules for mono and stereo mixes.
    function outputChannels() {
      if (MULTI) return doc.outChans;
      const a = active(); if (!a.length) return 0;
      const strips = a.flatMap(i => i.entry.strips.map(s => ({...s, n: i.entry.words.length, chans: i.entry.chans})));
      if (a.every(i => i.entry.chans === 1 && i.entry.words.length === 4)) return 1;   // rule 3: mono sounds without pan
      if (strips.every(s => s.panW !== null && s.pan <= -1) || strips.every(s => s.panW !== null && s.pan >= 1)) return 1;
      return 2;
    }
    function text() { return write(doc); }
    function commit(before) {   // after an edit: keep the undo step, refresh everything
      if (before !== undefined && before !== text()) { undo.push(before); if (undo.length > 200) undo.shift(); redo.length = 0; clearOutput(); }
      refresh();
    }
    // Replaces the whole document (typing, loading, undo). Items keep their id where possible, so selection and Free
    // positions survive.
    function setText(t, {keepUndo = false, fromTextArea = false} = {}) {
      const before = text(), old = doc;
      doc = parse(t, FORMAT);
      if (before !== t) clearOutput();
      // Keep selection and Free positions for lines whose text did not change.
      const keep = new Map(); old.items.forEach((it, k) => keep.set(k + '\u0000' + it.raw, it.id));
      const ids = new Map();
      const same = old.items.length === doc.items.length;   // same line count (an undo, an edit of one line): ids by position
      doc.items.forEach((it, k) => { const oldId = same ? old.items[k].id : keep.get(k + '\u0000' + it.raw); if (oldId !== undefined) ids.set(it.id, oldId); });
      for (const it of doc.items) if (ids.has(it.id)) it.id = ids.get(it.id);
      for (const id of [...sel]) if (!byId(id)) sel.delete(id);
      if (!keepUndo && before !== t) { undo.push(before); redo.length = 0; }
      refresh(fromTextArea);
    }
    // After every change: text field, error list, tables, inspector, drawing.
    function refresh(fromTextArea = false) {
      if (textArea && !fromTextArea) textArea.value = text();
      if (outsInput && document.activeElement !== outsInput) outsInput.value = doc.outChans ? String(doc.outChans) : '';
      if (errors) errors.textContent = doc.items.map((it, k) => it.kind === 'bad' ? 'Line ' + (k + 1) + ': ' + it.error + '.' : '').filter(Boolean).join('\n');
      renderPool(); renderInspector(); draw(); ctx.markChanged(); ctx.update();
    }

    // ---------------- sounds
    // Reads WAV files and stores each under the name used in the mixfile.
    async function loadFiles(files, {extra = false} = {}) {
      const added = [];
      for (const f of files) {
        const bytes = new Uint8Array(await f.arrayBuffer());
        let wav; try { wav = parseWave(bytes, false, true); } catch (e) { status.textContent = f.name + ': ' + e.message; continue; }
        let name = cdpName(f.name);
        if (isList() || (extrasOn && extra)) { const stem = name.slice(0, -4); let n = 2; while (sounds.has(name)) name = stem + '-' + n++ + '.wav'; }
        const restoresExtra = extrasOn && extra && extras.includes(name) && !sounds.has(name);
        sounds.set(name, {name, file: f.name, bytes, wav, rate: wav.rate, chans: wav.channels, d: wav.d, peaks: null, spec: []});
        if (SHOW) order.push(name);
        added.push(name);
        if (extrasOn && extra && !restoresExtra) extras.push(name);
      }
      if (added.length && (isList() || opts.clipReport || extrasOn)) clearOutput();
      refresh();
      return added;
    }
    // The ordered list uses the sound map's insertion order, independent of any entry times.
    const orderedNames = () => [...sounds.keys()];
    function reorderSound(name, index) {
      const names = orderedNames(), from = names.indexOf(name);
      if (from < 0 || !Number.isInteger(index)) return;
      names.splice(from, 1); names.splice(clamp(index, 0, names.length), 0, name);
      const ordered = names.map(n => [n, sounds.get(n)]);
      sounds.clear(); ordered.forEach(([n, s]) => sounds.set(n, s));
      clearOutput(); refresh();
    }
    function setSearchTimes(name, start, end) {
      if (!opts.searchTimes) return;
      if (start == null && end == null) searchTimes.delete(name);
      else searchTimes.set(name, [start, end]);
      clearOutput(); refresh();
    }
    // Text of the list file, with the optional search times.
    function soundListText() {
      return orderedNames().map(name => {
        const pair = opts.searchTimes && searchTimes.get(name);
        return name + (pair ? ' ' + pair.map(v => v == null ? '' : cdpNumber(v)).join(' ') : '');
      }).join('\n') + '\n';
    }
    // Limits that SYNCATTACK sets for the search times.
    function searchProblem(s) {
      const pair = searchTimes.get(s.name);
      if (!pair) return '';
      const [start, end] = pair;
      // ap_mix.c get_filesearch_data: F_SECSIZE=256, MAX_WINFAC=32, SAMPLE_RATE_DIVIDE=28000.
      const min = 256 * (s.rate > 28000 ? 2 : 1) / 32 / s.rate;
      if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || end < 0 || start + min >= end)
        return 'Search bounds for ' + s.name + ' must both be nonnegative and more than ' + fmt(min, 8) + ' s apart.';
      if (start >= s.d - min) return 'Search start for ' + s.name + ' must be before the effective file end (' + fmt(s.d - min, 8) + ' s).';
      return '';
    }
    const gridMarkers = () => opts.gridMarkers?.(ctx) || [];
    function setReplacement(name) {
      if (!opts.replacement || !sounds.has(name)) return;
      replacementName = name; clearOutput(); refresh();
    }
    // Independent positional list, not the sound pool: removing a queued sound never deletes its bytes
    // or a mixfile entry. Index-based movement preserves repeated names and MODEL's assignment order.
    const extraNames = () => extras.slice();
    function queueExtra(name) {
      if (!extrasOn || !sounds.has(name)) return;
      extras.push(name); clearOutput(); refresh();
    }
    function moveExtra(from, to) {
      if (!extrasOn || !Number.isInteger(from) || !Number.isInteger(to) || from < 0 || from >= extras.length) return;
      const [name] = extras.splice(from, 1); extras.splice(clamp(to, 0, extras.length), 0, name);
      clearOutput(); refresh();
    }
    function removeExtra(index) {
      if (!extrasOn || !Number.isInteger(index) || index < 0 || index >= extras.length) return;
      extras.splice(index, 1); clearOutput(); refresh();
    }
    function peaksOf(s, ch, columns) {
      s.peaks = s.peaks || [];
      if (s.peaks[ch]) return s.peaks[ch];
      const data = s.wav.pcm?.[ch] || s.wav.samples, n = Math.min(columns, data.length), lo = new Float32Array(n), hi = new Float32Array(n);
      for (let i = 0; i < data.length; i++) { const b = Math.floor(i * n / data.length), v = data[i]; if (v < lo[b]) lo[b] = v; if (v > hi[b]) hi[b] = v; }
      return (s.peaks[ch] = {lo, hi});
    }
    function spectrumOf(s, ch) {   // display only, computed once per sound and channel
      if (!s.spec[ch]) s.spec[ch] = spectrogram(s.wav.pcm?.[ch] || s.wav.samples);
      return s.spec[ch];
    }
    let audition = null;
    function play(s) { audition?.pause(); audition = new Audio(URL.createObjectURL(new Blob([s.bytes], {type: 'audio/wav'}))); audition.play().catch(() => {}); }

    // ---------------- editing
    // Text of a new line for a sound at a time and height.
    function newLine(s, time, y) {
      const t = num(Math.max(0, time), 5);
      if (MULTI) {
        const N = doc.outChans || 8, first = view === 'space' && y !== undefined ? clamp(Math.round(y), 1, N) : 1;
        return [s.name, t, String(s.chans), ...Array.from({length: s.chans}, (_, i) => [(i + 1) + ':' + ((first - 1 + i) % N + 1), '1.0']).flat()].join(' ');
      }
      if (s.chans === 1) return [s.name, t, '1', '1.0', view === 'pan' && y !== undefined ? num(clamp(y, -1, 1), 4) : '0'].join(' ');
      return [s.name, t, '2', '1.0', 'L', '1.0', 'R'].join(' ');
    }
    // Adds a line for a loaded sound and selects it.
    function addSound(name, time = 0, y) {
      const s = sounds.get(name); if (!s) return;
      if (!MULTI && s.chans > 2) { status.textContent = name + ' has ' + s.chans + ' channels: SUBMIX mixes mono and stereo sounds only.'; return; }
      if (MULTI && s.chans > (doc.outChans || 8)) { status.textContent = name + ' has more channels than the mixfile’s outputs.'; return; }
      const before = text();
      const item = parseItem(newLine(s, time, y), FORMAT, doc.outChans);
      doc.items.push(item); sel.clear(); sel.add(item.id);
      if (view === 'free' && y !== undefined) free.set(item.id, clamp(y, 0, 1));
      commit(before);
    }
    function reparse(item) {   // after setWords: read the item again (keeps its id)
      const r = parseItem(item.raw, FORMAT, doc.outChans);
      Object.assign(item, {raw: r.raw, kind: r.kind, prefix: r.prefix, body: r.body, entry: r.entry, error: r.error});
    }
    // Edits of one value. Each changes only its own word of the line and reads the line again.
    function setTime(item, t) { setWords(item, [[1, num(Math.max(0, t), 5)]]); reparse(item); }
    // Make a line's pans editable: 4-word lines get explicit pans (mono: 5 words, stereo: 7 words, DUMMY style).
    function explicitPans(item) {
      const e = item.entry; if (MULTI || e.words.length !== 4) return;
      const lv = e.words[3];
      if (e.chans === 1) setWords(item, [[4, '0']]); else setWords(item, [[4, 'L'], [5, lv], [6, 'R']]);
      reparse(item);
    }
    function setPan(item, k, pan) {
      explicitPans(item); const s = item.entry.strips[k];
      setWords(item, [[s.panW, panWord(pan, item.entry.words[s.panW], s.right)]]); reparse(item);
    }
    function setLevel(item, k, gain) {
      const s = item.entry.strips[k];
      setWords(item, [[s.levelW, levelWord(Math.max(0, gain), item.entry.words[s.levelW])]]); reparse(item);
    }
    function setOut(item, k, out) {
      const s = item.entry.strips[k];
      setWords(item, [[s.routeW, (s.ch + 1) + ':' + clamp(out, 1, doc.outChans)]]); reparse(item);
    }
    // Remove words (indices into the item's words) with the space in front of each, keeping every other separator.
    function removeWords(item, ks) {
      const parts = tokens(item.body), idx = [];
      parts.forEach((p, i) => { if (p && !/^\s+$/.test(p)) idx.push(i); });
      for (const k of [...ks].sort((a, b) => b - a)) {
        const i = idx[k]; if (i === undefined) continue;
        const from = i > 0 && /^\s+$/.test(parts[i - 1]) ? i - 1 : i; parts.splice(from, i - from + 1);
      }
      item.body = parts.join(''); item.raw = item.prefix + item.body; reparse(item);
    }
    function addRoute(item, ch, out, level = '1.0') { const n = item.entry.words.length; setWords(item, [[n, (ch + 1) + ':' + out], [n + 1, level]]); reparse(item); }
    function removeRoute(item, k) {
      const s = item.entry.strips[k];
      if (item.entry.strips.length < 2) { if (status) status.textContent = 'A line needs at least one route (newmix multichan).'; return false; }
      removeWords(item, [s.routeW, s.levelW]); return true;
    }
    function setOutChans(n) {   // the first line of a multichannel mixfile; lines are read again against the new count
      n = clamp(Math.round(n), 1, 64);
      const t = text(), lines = t.split(/\r?\n/), at = doc.items.findIndex(i => i.kind === 'header');
      if (at >= 0) lines[at] = String(n); else lines.unshift(String(n));
      setText(lines.join(doc.eol));
    }
    // Muting puts ';' in front of a line; unmuting takes it away.
    function mute(items, on) {
      const before = text();
      for (const it of items) {
        if (on && it.kind === 'entry') { it.prefix = ';'; it.raw = ';' + it.body; reparse(it); }
        else if (!on && it.kind === 'muted') { it.prefix = it.prefix.slice(0, -1); it.raw = it.prefix + it.body; reparse(it); }
      }
      commit(before);
    }
    function removeSelected() {
      const before = text(); doc.items = doc.items.filter(i => !sel.has(i.id)); sel.clear(); commit(before);
    }
    // Copies the selected lines, with their Free positions; the copies become the selection.
    function duplicateSelected() {
      const out = [];
      for (const it of entries().filter(i => sel.has(i.id))) { const copy = parseItem(it.raw, FORMAT, doc.outChans); doc.items.push(copy); if (free.has(it.id)) free.set(copy.id, free.get(it.id)); out.push(copy); }
      sel.clear(); out.forEach(c => sel.add(c.id)); return out;
    }
    // Undo and redo work on the text of the document.
    function doUndo(back = true) {
      const from = back ? undo : redo, to = back ? redo : undo; if (!from.length) return;
      to.push(text()); setText(from.pop(), {keepUndo: true});
    }

    // ---------------- geometry
    // Margins, then the visible part of the timeline in seconds and pixels.
    const M = {l: 50, r: 8, t: 6, b: 24};
    const outputEntries = () => outputDoc?.items.filter(i => i.kind === 'entry') || [];
    const outputEnd = () => outputEntries().reduce((end, it) => Math.max(end, it.entry.time + (lengthOf(it) ?? 1)), 0);
    function frame() {
      const w = canvas.clientWidth, h = canvas.clientHeight, end = dragEnd ?? Math.max((isEdit() ? duration() : 0) * 1.08, outputEnd() * 1.08, showClips() ? clipEnd * 1.08 : 0, gridMarkers().reduce((end, m) => Math.max(end, m.time * 1.08), 0), 2);   // the scale holds still while a block is dragged
      const [t0, t1] = zoom || [0, end];
      return {w, h, t0, t1, pw: w - M.l - M.r, ph: h - M.t - M.b};
    }
    // Time to pixels and back.
    const X = (f, t) => M.l + (t - f.t0) / (f.t1 - f.t0) * f.pw;
    const T = (f, x) => f.t0 + (x - M.l) / f.pw * (f.t1 - f.t0);
    // Ranges of the Pan and Level views.
    const PAN_RANGE = 1.5, DB_TOP = 12, DB_BOTTOM = -60;
    // u = place in the full height (0 top, 1 bottom); the vertical zoom shows the part [u0, u1].
    function U(v) {
      if (view === 'pan') return (clamp(v, -PAN_RANGE, PAN_RANGE) + PAN_RANGE) / (2 * PAN_RANGE);
      if (view === 'level') return (DB_TOP - clamp(dbOf(v), DB_BOTTOM, DB_TOP)) / (DB_TOP - DB_BOTTOM);
      if (view === 'space') return (v - .5) / Math.max(1, doc.outChans);
      return v;   // free
    }
    const yz = () => yzoom || [0, 1];
    const Y = (f, v) => { const [u0, u1] = yz(); return M.t + (U(v) - u0) / (u1 - u0) * f.ph; };
    function V(f, y) {   // the value at height y
      const [u0, u1] = yz(), u = clamp(u0 + (y - M.t) / f.ph * (u1 - u0), 0, 1);
      if (view === 'pan') return u * 2 * PAN_RANGE - PAN_RANGE;
      if (view === 'level') { const db = DB_TOP - u * (DB_TOP - DB_BOTTOM); return db <= DB_BOTTOM ? 0 : 10 ** (db / 20); }
      if (view === 'space') return u * Math.max(1, doc.outChans) + .5;
      return u;
    }
    function stripH(f) {   // block height grows with the vertical zoom
      const [u0, u1] = yz(), k = 1 / (u1 - u0), h = f.ph * k;
      return view === 'space' ? clamp(h / Math.max(1, doc.outChans) * .78, 8, 26 * Math.min(k, 3)) : view === 'free' ? clamp(h / 8, 16, 40 * Math.min(k, 3)) : clamp(h / 12, 12, 26 * Math.min(k, 3));
    }
    // Strips of one line in the current view: [{k, y, label}] (k = strip index, −1 = whole line in the Free view).
    function stripsOf(f, it) {
      const e = it.entry;
      if (view === 'free') {
        if (!free.has(it.id)) free.set(it.id, defaultFree(it));
        return [{k: -1, y: Y(f, free.get(it.id)), label: ''}];
      }
      return e.strips.map((s, k) => ({k, y: Y(f, view === 'pan' ? s.pan : view === 'level' ? s.level : s.out),
        label: MULTI ? ' ' + (s.ch + 1) + '→' + s.out : e.strips.length > 1 ? (s.ch ? ' R' : ' L') : ''}));
    }
    function defaultFree(it) { const n = Math.max(0, isEdit() ? entries().indexOf(it) : -1, outputEntries().indexOf(it)); return clamp(.08 + (n % 8) * .11, 0, 1); }

    // CDP -s / -e refer to active sound lines, which need not be in time order.
    function lineNumber(it) { return active().indexOf(it) + 1; }
    function lineInRange(it) {
      if (it.kind !== 'entry') return false;
      const target = targetField();
      if (target) return lineNumber(it) === ctx.state[target];
      if (!lineRangeOn()) return false;
      const [start, end] = lineFields.map(id => ctx.state[id]), n = lineNumber(it);
      return n >= (Number(start) || 1) && n <= (Number(end) || active().length);
    }
    // Copies the selection into the start and end line fields.
    function selectionToFields() {
      if ((!lineRangeOn() && !targetField()) || !isEdit()) return;
      const indexes = active().map((it, i) => sel.has(it.id) ? i + 1 : 0).filter(Boolean);
      if (!indexes.length) return;
      const target = targetField(), fields = target ? [target] : lineFields;
      const values = [Math.min(...indexes), Math.max(...indexes)];
      let changed = false;
      fields.forEach((id, i) => {
        if (id in ctx.state && ctx.state[id] !== values[i]) { ctx.state[id] = values[i]; ctx.touch(id); changed = true; }
      });
      if (changed) { ctx.markChanged(); ctx.sync(); }
    }

    // Output blocks are display only. Match the input's active lines by order, not by filename
    // (a transformation can change the name or have repeated instances of the same sound).
    function drawOutputLayer(c, f, sh) {
      const out = outputEntries(), source = isEdit() ? active() : [];
      if (!out.length) return;
      c.save(); c.strokeStyle = '#d7e8d2'; c.globalAlpha = .7; c.lineWidth = 1;
      source.slice(0, out.length).forEach((a, i) => {
        const b = out[i], as = stripsOf(f, a), bs = stripsOf(f, b);
        as.forEach((s, k) => {
          const dest = bs[Math.min(k, bs.length - 1)];
          if (!dest) return;
          c.beginPath(); c.moveTo(X(f, a.entry.time), s.y); c.lineTo(X(f, b.entry.time), dest.y); c.stroke();
        });
      });
      c.restore();
      for (const it of out) drawBlock(c, f, sh, it, {interactive: false});
    }

    // ---------------- drawing
    // Draws axes, ruler, markers, blocks, curve, playback cursor and, for the tests, the geometry in data-geom.
    function draw() {
      if (!canvas) return;
      const box = surface(canvas); if (!box) return;
      const {ctx: c} = box, f = frame(), sh = stripH(f);
      c.font = '11px ui-monospace,monospace'; c.textBaseline = 'middle';
      // axes (clipped to the plot's height: with a vertical zoom part of them is out of view)
      c.save(); c.beginPath(); c.rect(0, M.t - 6, f.w, f.ph + 12); c.clip();
      c.fillStyle = '#c8d6cf';
      if (view === 'pan') {
        c.fillStyle = '#20393c'; c.fillRect(M.l, M.t, f.pw, Y(f, -1) - M.t); c.fillRect(M.l, Y(f, 1), f.pw, M.t + f.ph - Y(f, 1));
        for (const [v, l] of [[-1, 'L −1'], [0, 'C 0'], [1, 'R 1']]) { hline(c, f, Y(f, v), v ? '#3f5f62' : '#4f7174'); label(c, l, M.l - 4, Y(f, v)); }
        c.fillStyle = '#7f9a95'; c.textAlign = 'left'; c.fillText('beyond hard left: quieter', M.l + 4, Y(f, -PAN_RANGE) + 8); c.fillText('beyond hard right: quieter', M.l + 4, Y(f, PAN_RANGE) - 8);
      } else if (view === 'level') {
        for (const db of [12, 6, 0, -6, -12, -24, -36, -48]) { hline(c, f, Y(f, 10 ** (db / 20)), db ? '#2f4a4d' : '#5d8084'); label(c, (db > 0 ? '+' : '') + db + ' dB', M.l - 4, Y(f, 10 ** (db / 20))); }
        label(c, '−∞', M.l - 4, M.t + f.ph);
      } else if (view === 'space') {
        for (let o = 1; o <= doc.outChans; o++) { hline(c, f, Y(f, o), '#2f4a4d'); label(c, 'out ' + o, M.l - 4, Y(f, o)); }
      }
      c.restore();
      if (yzoom) {   // where the visible part sits in the full height; drag in this margin to scroll
        c.fillStyle = '#26403f'; c.fillRect(2, M.t, 4, f.ph); c.fillStyle = '#ffb178'; c.fillRect(2, M.t + yzoom[0] * f.ph, 4, Math.max(4, (yzoom[1] - yzoom[0]) * f.ph));
      }
      // time ruler
      const span = f.t1 - f.t0, step = [.01, .05, .1, .25, .5, 1, 2, 5, 10, 30, 60, 120, 300].find(s => span / s <= 12) || (opts.output && span > 7200 ? 10 ** Math.ceil(Math.log10(span / 12)) : 600);
      c.textAlign = 'center';
      for (let t = Math.ceil(f.t0 / step) * step; t <= f.t1 + 1e-9; t += step) {
        const x = X(f, t); c.strokeStyle = '#26403f'; c.beginPath(); c.moveTo(x, M.t); c.lineTo(x, M.t + f.ph); c.stroke();
        c.fillStyle = '#c8d6cf'; c.fillText(fmt(t, 3) + ' s', x, f.h - 10);
      }
      // the silence CDP skips
      const a = isEdit() ? active() : [];
      if (a.length && firstEntry() > 0) {
        const x1 = X(f, firstEntry()), x0 = X(f, 0);
        if (x1 > M.l) { c.fillStyle = '#ffffff10'; c.fillRect(Math.max(M.l, x0), M.t, x1 - Math.max(M.l, x0), f.ph); c.fillStyle = '#9fb7b0'; c.textAlign = 'left'; c.fillText('CDP skips this silence', Math.max(M.l, x0) + 4, M.t + f.ph - 22); }
      }
      // -s / -e
      for (const [id, colour] of (opts.lines || opts.lineTarget) ? [] : [['start', '#ffb178'], ['end', '#ffb178']]) {
        const v = ctx.state[id]; if (!(v > 0)) continue;
        const x = X(f, v); if (x < M.l || x > M.l + f.pw) continue;
        c.setLineDash([4, 3]); c.strokeStyle = colour; c.beginPath(); c.moveTo(x, M.t); c.lineTo(x, M.t + f.ph); c.stroke(); c.setLineDash([]);
        c.fillStyle = colour; c.textAlign = 'left'; c.fillText(id === 'start' ? '-s' : '-e', x + 3, M.t + 8);
      }
      // blocks: muted first, then lines (those brought forward later in front), selected last
      hits = [];
      const rank = it => (it.kind === 'muted' ? 0 : sel.has(it.id) ? 2e9 : 1e9) + (raised.get(it.id) || 0);
      const order = (isEdit() ? [...entries()] : []).sort((p, q) => rank(p) - rank(q));
      c.save(); c.beginPath(); c.rect(M.l, M.t - 2, f.pw, f.ph + 4); c.clip();
      drawPanOverlay(c, f);
      for (const it of order) drawBlock(c, f, sh, it, {alpha: outputDoc ? .25 : 1});
      drawOutputLayer(c, f, sh);
      if (view === 'pan' && opts.panCurve && ctx.curves?.lane(opts.panCurve)) {
        c.save(); c.strokeStyle = '#ffce80'; c.lineWidth = 2; c.beginPath();
        for (let x = 0; x <= f.pw; x += 2) {
          const y = Y(f, ctx.curves.valueAt(opts.panCurve, T(f, M.l + x)));
          x ? c.lineTo(M.l + x, y) : c.moveTo(M.l + x, y);
        }
        c.stroke(); c.restore();
      }
      if (drag?.marquee) { const r = drag.marquee; c.strokeStyle = '#ffb178'; c.setLineDash([3, 3]); c.strokeRect(r.x, r.y, r.w, r.h); c.setLineDash([]); }
      if (playing) { const x = X(f, playOffset + (player?.currentTime || 0)); c.strokeStyle = '#ffe3a3'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, M.t); c.lineTo(x, M.t + f.ph); c.stroke(); c.lineWidth = 1; }
      c.restore();
      if (showClips()) {   // raw CDP report positions; events on the same display pixel share a tick
        c.save(); c.strokeStyle = '#ff5555'; c.lineWidth = 1.5;
        const pixels = new Set();
        for (const t of clips) { const x = Math.round(X(f, t)); if (x >= M.l && x <= M.l + f.pw) pixels.add(x); }
        c.beginPath(); for (const x of pixels) { c.moveTo(x, M.t + f.ph - 6); c.lineTo(x, M.t + f.ph + 5); } c.stroke();
        c.restore();
      }
      if (opts.gridMarkers) {
        c.save(); c.lineWidth = 2;
        for (const mark of gridMarkers()) {
          const x = X(f, mark.time); if (x < M.l || x > M.l + f.pw) continue;
          c.strokeStyle = mark.used ? '#ffb178' : '#829b99';
          c.beginPath(); c.moveTo(x, M.t + f.ph - (mark.used ? 12 : 5)); c.lineTo(x, M.t + f.ph + 5); c.stroke();
        }
        c.restore();
      }
      canvas.dataset.geom = JSON.stringify({l: M.l, t: M.t, pw: f.pw, ph: f.ph, t0: f.t0, t1: f.t1, u0: yz()[0], u1: yz()[1], view, blocks: hits.map(h => ({id: h.id, k: h.k, x: h.x, y: h.y, w: h.w, h: h.h}))});
    }
    // Pan range that the process will use, as a band.
    function drawPanOverlay(c, f) {
      const band = view === 'pan' && opts.panBand?.(ctx.state, ctx.mode);
      if (!band || !band.every(Number.isFinite)) return;
      const [lo, hi] = band.map(v => Y(f, v)).sort((a, b) => a - b);
      c.save(); c.fillStyle = '#ffc78028'; c.fillRect(M.l, lo, f.pw, Math.max(1, hi - lo));
      c.setLineDash([5, 3]); hline(c, f, lo, '#ffc780'); hline(c, f, hi, '#ffc780'); c.restore();
    }
    // Drawing helpers.
    function hline(c, f, y, ink) { c.strokeStyle = ink; c.beginPath(); c.moveTo(M.l, y); c.lineTo(M.l + f.pw, y); c.stroke(); }
    function label(c, s, x, y) { c.fillStyle = '#c8d6cf'; c.textAlign = 'right'; c.fillText(s, x, y); }
    // One block: a rectangle per strip with waveform or spectrum, a hatched one when the sound is missing.
    function drawBlock(c, f, sh, it, {alpha = 1, interactive = true} = {}) {
      const e = it.entry, s = soundOf(it), d = s ? s.d : 1, x0 = X(f, e.time), x1 = X(f, e.time + d), w = Math.max(3, x1 - x0);
      const strips = stripsOf(f, it), on = interactive && sel.has(it.id), ranged = interactive && lineInRange(it), colour = colourOf(e.name);
      c.globalAlpha = alpha * (it.kind === 'muted' ? .35 : 1);
      for (const p of strips) {
        const y = p.y - sh / 2;
        c.fillStyle = colour + (s ? 'cc' : '55'); c.fillRect(x0, y, w, sh);
        if (s && content !== 'none' && w > 6) {
          const ch = p.k < 0 ? 0 : e.strips[p.k].ch;
          c.save(); c.beginPath(); c.rect(x0, y, w, sh); c.clip();
          if (content === 'spectrum') { c.globalAlpha *= .85; c.drawImage(spectrumOf(s, Math.min(ch, s.chans - 1)), x0, y, w, sh); }
          else {
            const pk = peaksOf(s, Math.min(ch, s.chans - 1), 1200), n = pk.lo.length; c.strokeStyle = '#11292b'; c.beginPath();
            for (let px = 0; px < w; px++) {
              const a = Math.floor(px / w * n), b = Math.max(a + 1, Math.floor((px + 1) / w * n)); let lo = 0, hi = 0;
              for (let i = a; i < b; i++) { lo = Math.min(lo, pk.lo[i]); hi = Math.max(hi, pk.hi[i]); }
              c.moveTo(x0 + px + .5, y + sh / 2 - hi * sh * .46); c.lineTo(x0 + px + .5, y + sh / 2 - lo * sh * .46 + .5);
            }
            c.stroke();
          }
          c.restore();
        }
        if (!s) {   // missing sound: hatched, open end
          c.save(); c.beginPath(); c.rect(x0, y, w, sh); c.clip(); c.strokeStyle = '#ffffff40';
          for (let k = -sh; k < w; k += 7) { c.beginPath(); c.moveTo(x0 + k, y + sh); c.lineTo(x0 + k + sh, y); c.stroke(); }
          c.restore(); c.setLineDash([3, 3]); c.strokeStyle = '#ffb178'; c.beginPath(); c.moveTo(x0 + w, y); c.lineTo(x0 + w, y + sh); c.stroke(); c.setLineDash([]);
        }
        c.strokeStyle = on ? '#ffb178' : ranged ? '#c1e4a8' : '#0d2224'; c.lineWidth = on || ranged ? 2 : 1; c.strokeRect(x0 + .5, y + .5, w - 1, sh - 1); c.lineWidth = 1;
        if (w > 36 && sh >= 12) { c.fillStyle = '#f4f3eb'; c.textAlign = 'left'; c.fillText(fitText(c, (it.kind === 'muted' ? '; ' : '') + e.name + p.label, w - 6), x0 + 4, p.y); }
        if (interactive) hits.push({id: it.id, k: p.k, x: x0, y, w, h: sh});
      }
      if (strips.length > 1) {   // the connector at the line's start: grab it to move every strip of the line together
        const ys = strips.map(p => p.y), top = Math.min(...ys) - sh / 2, bottom = Math.max(...ys) + sh / 2;
        c.fillStyle = on ? '#ffb178' : '#f4f3eb'; c.fillRect(x0 - 3, top, 6, bottom - top); c.strokeStyle = '#0d2224'; c.strokeRect(x0 - 3.5, top + .5, 7, bottom - top - 1);
        if (interactive) hits.push({id: it.id, k: -1, x: x0 - 6, y: top, w: 12, h: bottom - top});
      }
      c.globalAlpha = 1;
    }
    function fitText(c, s, w) { if (c.measureText(s).width <= w) return s; while (s.length > 1 && c.measureText(s + '…').width > w) s = s.slice(0, -1); return s + '…'; }

    // ---------------- pointer
    // Front block under the pointer.
    function hitAt(x, y) { for (let i = hits.length - 1; i >= 0; i--) { const h = hits[i]; if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h; } return null; }
    const pos = e => { const r = canvas.getBoundingClientRect(); return {x: e.clientX - r.left, y: e.clientY - r.top}; };
    // Time grid first, then the edges of other blocks within 6 pixels.
    function snapTime(t, moving) {
      const g = Number(gridSel.value); if (g > 0) t = Math.round(t / g) * g;
      if (edgeSnap.checked) {
        const f = frame(), tol = 6 / f.pw * (f.t1 - f.t0); let best = null;
        for (const it of active()) {
          if (moving.has(it.id)) continue;
          const d = lengthOf(it) ?? 0;
          for (const v of [it.entry.time, it.entry.time + d]) if (Math.abs(v - t) <= tol && (best === null || Math.abs(v - t) < Math.abs(best - t))) best = v;
        }
        if (best !== null) t = best;
      }
      return Math.max(0, t);
    }
    // Press: play from here, scroll, select, frame, or start a drag. Option duplicates.
    function onDown(e) {
      if (e.button !== 0) return;
      canvas.focus(); const p = pos(e), f = frame();
      if (isEdit() && !opts.lines && !opts.output && p.y > M.t + f.ph && e.altKey) { playFrom(snapTime(T(f, p.x), new Set())); return; }   // Option-click on the time ruler
      if (p.x < M.l && yzoom) { drag = {scroll: yzoom.slice(), y0: p.y}; canvas.setPointerCapture(e.pointerId); return; }   // left margin: scroll up and down
      if (!isEdit()) return;
      const h = hitAt(p.x, p.y);
      if (SHOW) { if (!e.shiftKey) sel.clear(); if (h) { sel.add(h.id); raise([h.id]); } renderInspector(); draw(); return; }   // look, select; no edits
      if (!h) {
        if (!e.shiftKey) sel.clear();
        drag = {marquee: {x: p.x, y: p.y, w: 0, h: 0}, x0: p.x, y0: p.y, base: new Set(sel)}; canvas.setPointerCapture(e.pointerId); renderInspector(); draw(); return;
      }
      if (e.shiftKey && !e.altKey) { if (sel.has(h.id)) sel.delete(h.id); else sel.add(h.id); selectionToFields(); renderInspector(); draw(); return; }
      if (!sel.has(h.id)) { sel.clear(); sel.add(h.id); }
      raise([h.id]); dragEnd = f.t1;
      const before = text();
      if (e.altKey) duplicateSelected();   // Option-drag duplicates the selection
      const items = entries().filter(i => sel.has(i.id));
      const grabbed = e.altKey ? items.find(i => i.raw === byId(h.id)?.raw) || items[0] : byId(h.id);
      drag = {before, x0: p.x, y0: p.y, moved: false, grab: grabbed?.id, k: h.k, one: items.length === 1 && h.k >= 0,
        start: items.map(i => ({id: i.id, time: i.entry.time, raw: i.raw, free: free.get(i.id) ?? defaultFree(i), strips: i.entry.strips.map(s => ({...s}))})), v0: V(f, p.y)};
      canvas.setPointerCapture(e.pointerId); renderInspector(); draw();
    }
    // Drag. Every move starts again from the saved lines, so rounding does not add up.
    function onMove(e) {
      if (!drag) { const q = pos(e), h = hitAt(q.x, q.y); canvas.style.cursor = h ? (h.k < 0 && view !== 'free' ? 'move' : 'grab') : q.x < M.l && yzoom ? 'ns-resize' : 'default'; return; }
      const p = pos(e), f = frame();
      if (drag.scroll) { const [u0, u1] = drag.scroll, du = (p.y - drag.y0) / f.ph; setYZoom(u0 + du, u1 + du); return; }
      if (drag.marquee) {
        const r = drag.marquee; r.x = Math.min(drag.x0, p.x); r.y = Math.min(drag.y0, p.y); r.w = Math.abs(p.x - drag.x0); r.h = Math.abs(p.y - drag.y0);
        sel.clear(); drag.base.forEach(id => sel.add(id));
        for (const h of hits) if (h.x < r.x + r.w && h.x + h.w > r.x && h.y < r.y + r.h && h.y + h.h > r.y) sel.add(h.id);
        draw(); return;
      }
      // Shift keeps one direction.
      let dx = p.x - drag.x0, dy = p.y - drag.y0;
      if (!drag.moved && Math.hypot(dx, dy) < 3) return;
      if (e.shiftKey) { if (drag.lock === undefined) drag.lock = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'; } else drag.lock = undefined;
      if (drag.lock === 'x') dy = 0; if (drag.lock === 'y') dx = 0;
      drag.moved = true;
      const dt = dx / f.pw * (f.t1 - f.t0), moving = new Set(drag.start.map(s => s.id));
      const grab = drag.start.find(s => s.id === drag.grab) || drag.start[0];
      const shift = snapTime(grab.time + dt, moving) - grab.time;
      const v1 = V(f, drag.y0 + dy);
      // Time is shared by the whole selection; the vertical value depends on the view.
      for (const s of drag.start) {
        const it = byId(s.id); if (!it || !it.entry) continue;
        it.raw = s.raw; reparse(it);
        if (dx) setTime(it, Math.max(0, s.time + shift));
        if (!dy) continue;
        if (view === 'free') { free.set(it.id, clamp(s.free + dy / f.ph * (yz()[1] - yz()[0]), 0, 1)); continue; }
        const ks = drag.one ? [drag.k] : s.strips.map((_, k) => k);
        for (const k of ks) {
          const st = s.strips[k];
          if (view === 'pan') {
            let pan = clamp(st.pan + (v1 - drag.v0), -PAN_RANGE, PAN_RANGE);
            if (panSnap.checked) for (const v of [-1, 0, 1]) if (Math.abs(pan - v) < .08) pan = v;
            setPan(it, k, Number(pan.toFixed(4)));
          } else if (view === 'level') {
            const d0 = dbOf(drag.v0 || 1e-9), d1 = dbOf(v1 || 1e-9), db = clamp(dbOf(st.level) + (d1 - d0), DB_BOTTOM - 1, DB_TOP);
            setLevel(it, k, db < DB_BOTTOM ? 0 : 10 ** (db / 20));
          } else if (view === 'space') setOut(it, k, Math.round(st.out + (v1 - drag.v0)));
        }
      }
      if (textArea) textArea.value = text();
      draw(); showSelection();
    }
    // End of a drag: one undo step for the whole movement.
    function onUp() {
      if (!drag) return;
      const d = drag; drag = null; dragEnd = null;
      if (d.marquee || d.scroll) { if (d.marquee) selectionToFields(); renderInspector(); draw(); return; }
      selectionToFields();
      if (d.moved || d.before !== text()) commit(d.before); else { renderInspector(); draw(); }
    }
    // Keys: undo, redo, select all, delete, mute, move by the grid step.
    function onKey(e) {
      if (!isEdit()) return;
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); doUndo(!e.shiftKey); return; }
      if (mod && e.key.toLowerCase() === 'y') { e.preventDefault(); doUndo(false); return; }
      if (mod && e.key.toLowerCase() === 'a') { e.preventDefault(); entries().forEach(i => sel.add(i.id)); selectionToFields(); renderInspector(); draw(); return; }
      if (SHOW) return;
      if (!sel.size) return;
      if (e.key === 'Backspace' || e.key === 'Delete') { e.preventDefault(); removeSelected(); return; }
      if (e.key.toLowerCase() === 'm' && !mod) { e.preventDefault(); const items = entries().filter(i => sel.has(i.id)); mute(items, items.some(i => i.kind === 'entry')); return; }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault(); const before = text(), g = Number(gridSel.value) || .01, dir = e.key === 'ArrowLeft' ? -1 : 1;
        for (const it of entries().filter(i => sel.has(i.id))) setTime(it, it.entry.time + dir * g);
        commit(before);
      }
    }
    // Wheel: Option zooms the height, Ctrl or Cmd the time, Shift scrolls.
    function onWheel(e) {
      const f = frame();
      if (e.altKey) {   // Option + wheel: vertical zoom around the pointer
        e.preventDefault(); const [u0, u1] = yz(), u = u0 + clamp((pos(e).y - M.t) / f.ph, 0, 1) * (u1 - u0), k = Math.exp((e.deltaY || e.deltaX) * .01);
        setYZoom(u - (u - u0) * k, u + (u1 - u) * k); return;
      }
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault(); const t = T(f, pos(e).x), k = Math.exp(e.deltaY * .01);
        setZoom(t - (t - f.t0) * k, t + (f.t1 - t) * k);
      } else if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
        e.preventDefault(); const dt = (e.deltaX || e.deltaY) / f.pw * (f.t1 - f.t0); setZoom(f.t0 + dt, f.t1 + dt);
      }
    }
    function setZoom(t0, t1) {
      if (t1 - t0 < .02) return;
      if (t0 < 0) { t1 -= t0; t0 = 0; }
      zoom = [t0, t1]; draw();
    }
    function setYZoom(u0, u1) {   // keep the span, slide it back inside 0–1; the whole height means no zoom
      const span = Math.min(1, Math.max(.04, u1 - u0));
      if (span >= 1) { yzoom = null; draw(); return; }
      u0 = clamp(u0, 0, 1 - span); yzoom = [u0, u0 + span]; draw();
    }
    function fitHeight() {   // the height of every block, plus a little room
      const f = frame(), items = [...(isEdit() ? entries() : []), ...outputEntries()]; if (!items.length) { setYZoom(0, 1); return; }
      const us = items.flatMap(it => stripsOf(f, it).map(p => clamp(U(p.k < 0 ? free.get(it.id) : view === 'pan' ? it.entry.strips[p.k].pan : view === 'level' ? it.entry.strips[p.k].level : it.entry.strips[p.k].out), 0, 1)));
      const pad = .06, lo = Math.min(...us) - pad, hi = Math.max(...us) + pad;
      setYZoom(lo, hi);
    }
    // Blocks brought forward stay in front.
    function raise(ids) { for (const id of ids) raised.set(id, ++raiseN); }
    function reveal(items) {   // scroll the maquette (time and height) so these lines are in view
      if (!items.length || !canvas) return;
      const f = frame(), t0 = Math.min(...items.map(i => i.entry.time)), t1 = Math.max(...items.map(i => i.entry.time + (lengthOf(i) ?? 0)));
      if (zoom && (t0 < f.t0 || t0 > f.t1)) { const span = f.t1 - f.t0; setZoom(Math.max(0, t0 - span * .1), Math.max(0, t0 - span * .1) + span); }
      else if (zoom && t1 > f.t1 && t1 - t0 < f.t1 - f.t0) setZoom(t1 - (f.t1 - f.t0) * .95, t1 + (f.t1 - f.t0) * .05);
      if (yzoom) {
        const us = items.flatMap(it => stripsOf(f, it).map(p => clamp(U(p.k < 0 ? free.get(it.id) : view === 'pan' ? it.entry.strips[p.k].pan : view === 'level' ? it.entry.strips[p.k].level : it.entry.strips[p.k].out), 0, 1)));
        const lo = Math.min(...us), hi = Math.max(...us), [u0, u1] = yzoom;
        if (lo < u0 || hi > u1) setYZoom((lo + hi) / 2 - (u1 - u0) / 2, (lo + hi) / 2 + (u1 - u0) / 2);
      }
    }
    // Sets the start field and renders.
    function playFrom(t) {
      if (!('start' in ctx.state)) return;
      ctx.state.start = Number(num(t, 4)); ctx.touch('start'); ctx.markChanged(); ctx.sync();
      if (!document.getElementById('render').disabled) document.getElementById('render').click();
    }

    // ---------------- pool, inspector, status
    // Descriptions of a sound for the tables.
    const formatOf = s => s.wav.type === 3 ? '32-bit float' : s.wav.bits + '-bit';
    const infoOf = s => s.chans + ' ch · ' + s.rate + ' Hz · ' + formatOf(s);
    // Below the maquette: the mixfile's lines and the loaded sounds. A click on a row selects its block(s) and brings them forward.
    // Selects lines from a table row.
    function pick(items, ev) {
      if (!items.length) return;
      if (ev?.shiftKey) items.forEach(i => sel.has(i.id) ? sel.delete(i.id) : sel.add(i.id)); else { sel.clear(); items.forEach(i => sel.add(i.id)); }
      selectionToFields(); raise(items.map(i => i.id)); reveal(items); renderInspector(); draw();
    }
    const clickable = (tr, items) => { tr.tabIndex = 0; tr.onclick = ev => pick(items(), ev); tr.onkeydown = ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); pick(items(), ev); } }; return tr; };
    const table = (caption, heads, rows, empty) => el('table', {}, el('caption', {text: caption}), el('thead', {}, el('tr', {}, ...heads.map(h => el('th', {text: h})))),
      el('tbody', {}, ...(rows.length ? rows : [el('tr', {}, el('td', {class: 'empty', colspan: String(heads.length), text: empty}))])));
    // Table of the ordered sound list (list role), with arrows and dragging.
    function renderOrderedSounds() {
      const names = orderedNames();
      const rows = names.map((name, i) => {
        const s = sounds.get(name), button = (text, title, action, disabled = false) => el('button', {text, title, disabled, onclick: action});
        const pair = searchTimes.get(name) || [null, null];
        const searchField = (k, label) => {
          const input = el('input', {type: 'number', step: 'any', min: '0', value: pair[k] ?? '', 'aria-label': label + ' for ' + name, style: 'width:7em'});
          input.onchange = () => {
            const values = (searchTimes.get(name) || [null, null]).slice();
            values[k] = input.value === '' ? null : input.valueAsNumber;
            setSearchTimes(name, ...values);
          };
          return el('td', {}, input);
        };
        const tr = el('tr', {draggable: 'true', 'data-name': name, title: 'Drag to move this sound in the command order.'},
          el('td', {text: String(i + 1)}), el('td', {class: 'name', text: name + (s.file !== name ? ' (' + s.file + ')' : '')}),
          el('td', {text: String(s.chans)}), el('td', {text: String(s.rate)}), el('td', {text: formatOf(s)}), el('td', {text: fmt(s.d, 4)}),
          ...(opts.searchTimes ? [searchField(0, 'Search start (s)'), searchField(1, 'Search end (s)')] : []),
          el('td', {}, button('▶', 'Play this sound alone', () => play(s)), ' ',
            button('↑', 'Move up', () => reorderSound(name, i - 1), i === 0), ' ',
            button('↓', 'Move down', () => reorderSound(name, i + 1), i === names.length - 1), ' ',
            button('Remove', 'Remove this sound from the list', () => { sounds.delete(name); searchTimes.delete(name); clearOutput(); refresh(); })));
        tr.ondragstart = ev => ev.dataTransfer.setData('text/x-cdp-sound-order', name);
        tr.ondragover = ev => { if (!ev.dataTransfer.types.includes('text/x-cdp-sound-order')) return; ev.preventDefault(); tr.classList.add('mq-drop'); };
        tr.ondragleave = () => tr.classList.remove('mq-drop');
        tr.ondrop = ev => { ev.preventDefault(); tr.classList.remove('mq-drop'); const n = ev.dataTransfer.getData('text/x-cdp-sound-order'); if (n) reorderSound(n, i); };
        return tr;
      });
      soundList.replaceChildren(table('Sounds in command order', ['#', 'Sound (name)', 'Ch', 'Rate (Hz)', 'Format', 'Length (s)', ...(opts.searchTimes ? ['Search start (s)', 'Search end (s)'] : []), ''], rows, 'Load sounds, then drag or use the arrows to set their order.'));
    }
    // Table of the second sound list (ADDTOMIX, MODEL).
    function renderExtras() {
      if (!extrasList) return;
      const activeLines = active();
      const rows = extras.map((name, i) => {
        const s = sounds.get(name), e = activeLines[i]?.entry;
        const mismatch = modelExtras && (!e || (s && s.chans !== e.chans));
        const button = (text, title, action, disabled = false) => el('button', {text, title, disabled, onclick: action});
        const tr = el('tr', {draggable: 'true', 'data-extra-index': String(i), class: !s || mismatch ? 'missing' : '', title: 'Drag to change command order'},
          el('td', {text: String(i + 1)}), el('td', {class: 'name', text: name}),
          ...(modelExtras ? [el('td', {class: 'name', text: e ? e.name + ' (' + e.chans + ' ch)' : 'No corresponding sound line'})] : []),
          el('td', {text: s ? String(s.chans) : 'missing'}), el('td', {text: s ? String(s.rate) : ''}), el('td', {text: s ? fmt(s.d, 4) : ''}),
          el('td', {}, s ? button('▶', 'Play this sound alone', () => play(s)) : null, ' ',
            button('↑', 'Move up', () => moveExtra(i, i - 1), i === 0), ' ',
            button('↓', 'Move down', () => moveExtra(i, i + 1), i === extras.length - 1), ' ',
            button('Remove', 'Remove from this list only', () => removeExtra(i))));
        tr.ondragstart = ev => ev.dataTransfer.setData('text/x-cdp-extra-order', String(i));
        tr.ondragover = ev => { if (!ev.dataTransfer.types.includes('text/x-cdp-extra-order')) return; ev.preventDefault(); tr.classList.add('mq-drop'); };
        tr.ondragleave = () => tr.classList.remove('mq-drop');
        tr.ondrop = ev => { ev.preventDefault(); tr.classList.remove('mq-drop'); const from = ev.dataTransfer.getData('text/x-cdp-extra-order'); if (from !== '') moveExtra(Number(from), i); };
        return tr;
      });
      extrasList.replaceChildren(table(modelExtras ? 'Replacement sounds (' + extras.length + ' of ' + activeLines.length + ' required)' : 'Sounds to append (' + extras.length + ')',
        ['#', 'Sound (name)', ...(modelExtras ? ['Replaces'] : []), 'Ch', 'Rate (Hz)', 'Length (s)', ''], rows,
        'Load files here, or queue sounds from the sound table. Drag or use the arrows to change order.'));
    }
    // The two tables under the maquette: lines and sounds.
    function renderPool() {
      if (!lineList) return;
      if (isList()) { renderOrderedSounds(); return; }
      const lines = entries().map(it => {
        const e = it.entry, s = soundOf(it), line = (opts.lines || opts.lineTarget || modelExtras) ? lineNumber(it) || '—' : doc.items.indexOf(it) + 1;
        const vals = e.strips.map(x => MULTI ? (x.ch + 1) + ':' + x.out + ' ' + fmt(x.level, 3) : fmt(x.level, 3) + (x.pan === undefined ? '' : ' ' + fmt(x.pan, 3))).join(' | ');
        const extraName = modelExtras && it.kind === 'entry' ? extras[lineNumber(it) - 1] : null, extraSound = sounds.get(extraName);
        return clickable(el('tr', {class: (it.kind === 'muted' ? 'muted' : '') + (s ? '' : ' missing'), 'data-id': String(it.id), title: 'Select this block and bring it forward'},
          el('td', {text: String(line)}), el('td', {class: 'name', text: (it.kind === 'muted' ? '; ' : '') + e.name}), el('td', {text: fmt(e.time, 4)}), el('td', {text: String(e.chans)}),
          el('td', {text: vals}), el('td', {text: s ? fmt(e.time + s.d, 4) : 'missing'}),
          ...(modelExtras ? [el('td', {class: 'name', 'data-model-line': String(line), style: it.kind === 'entry' && (!extraSound || extraSound.chans !== e.chans) ? 'color:var(--orange)' : '',
            text: it.kind !== 'entry' ? '—' : !extraName ? 'Choose replacement' : extraName + (extraSound ? ' (' + extraSound.chans + ' ch)' : ' (missing)')})] : [])), () => [it]);
      });
      lineList.replaceChildren(table('Mixfile lines', ['Line', 'Sound', 'Time (s)', 'Ch', MULTI ? 'Routes, levels' : 'Level, pan', 'Ends (s)', ...(modelExtras ? ['Replacement'] : [])], lines, 'No lines yet.'));
      const named = [...new Set(entries().map(i => i.entry.name))], rows = [];
      if (SHOW) {   // the ordered list CDP receives (a sound may come more than once)
        const btn = (t, title, f, off) => el('button', {text: t, title, disabled: !!off, onclick: ev => { ev.stopPropagation(); f(); refresh(); }});
        order.forEach((n, i) => {
          const s = sounds.get(n);
          rows.push(clickable(el('tr', {title: (s.file === s.name ? s.name : s.file + ' → ' + s.name + ' (name in the mixfile)') + '. Click: select its blocks.'},
            el('td', {text: String(i + 1)}), el('td', {class: 'name', text: s.name + (s.file === s.name ? '' : '  (' + s.file + ')')}), el('td', {text: String(s.chans)}), el('td', {text: String(s.rate)}), el('td', {text: formatOf(s)}),
            el('td', {text: fmt(s.d, 4)}),
            el('td', {}, el('button', {text: '▶', title: 'Play this sound alone', onclick: ev => { ev.stopPropagation(); play(s); }}), ' ',
              btn('↑', 'Earlier in the list', () => { [order[i - 1], order[i]] = [order[i], order[i - 1]]; }, i === 0), ' ',
              btn('↓', 'Later in the list', () => { [order[i + 1], order[i]] = [order[i], order[i + 1]]; }, i === order.length - 1), ' ',
              btn('+', 'Use this sound once more, at the end of the list', () => { order.push(n); }), ' ',
              btn('✕', 'Take it out of the list', () => { order.splice(i, 1); if (!order.includes(n)) sounds.delete(n); }))),
          () => entries().filter(e => e.entry.name === n)));
        });
        soundList.replaceChildren(table('Sounds, in the order CDP receives them', ['#', 'Sound', 'Ch', 'Rate (Hz)', 'Format', 'Length (s)', ''], rows, 'Load sounds (two or more), in order.'));
        markRows(); return;
      }
      // Sounds of an ordinary mixfile page: play, add a line, and the buttons for the extra lists.
      for (const s of sounds.values()) {
        const tr = clickable(el('tr', {draggable: 'true', title: (s.file === s.name ? s.name : s.file + ' → ' + s.name + ' (name in the mixfile)') + '. Click: select its blocks. Drag onto the maquette to add a line.'},
          el('td', {class: 'name', text: s.name + (s.file === s.name ? '' : '  (' + s.file + ')')}), el('td', {text: String(s.chans)}), el('td', {text: String(s.rate)}), el('td', {text: formatOf(s)}),
          el('td', {text: fmt(s.d, 4)}), el('td', {text: String(entries().filter(i => i.entry.name === s.name).length)}),
          el('td', {}, el('button', {text: '▶', title: 'Play this sound alone (not a mix)', onclick: ev => { ev.stopPropagation(); play(s); }}), ' ',
            el('button', {text: 'Add', title: 'Add a line for this sound at the end of the mix', onclick: ev => { ev.stopPropagation(); addSound(s.name, duration()); }}),
            extrasOn ? el('button', {text: modelExtras ? 'Queue replacement' : 'Queue addition', 'data-queue-extra': s.name,
              title: 'Add this sound to the separate command list, not the input mixfile', onclick: ev => { ev.stopPropagation(); queueExtra(s.name); }}) : null,
            replacementOn() ? el('button', {text: replacementName === s.name ? 'New name ✓' : 'Use as new name', 'aria-pressed': String(replacementName === s.name),
              'data-replacement': s.name, title: 'Duplicate selected lines using this sound (newname)', onclick: ev => { ev.stopPropagation(); setReplacement(s.name); }}) : null)),
          () => entries().filter(i => i.entry.name === s.name));
        tr.ondragstart = ev => ev.dataTransfer.setData('text/x-cdp-sound', s.name);
        rows.push(tr);
      }
      for (const n of named.filter(n => !sounds.has(n))) rows.push(clickable(el('tr', {class: 'missing', title: 'Load this file (Load sounds): its name must match'}, el('td', {class: 'name', text: n}), el('td', {colspan: '6', text: 'missing'})), () => entries().filter(i => i.entry.name === n)));
      soundList.replaceChildren(table('Sounds', ['Sound', 'Ch', 'Rate (Hz)', 'Format', 'Length (s)', 'Lines', ''], rows, 'Load sounds, or drop WAV files on the maquette.'));
      if (extrasOn) renderExtras();
      markRows();
    }
    function markRows() { lineList?.querySelectorAll('tr[data-id]').forEach(tr => { const id = Number(tr.dataset.id); tr.classList.toggle('on', sel.has(id)); if ((opts.lines || opts.lineTarget) && byId(id)) tr.classList.toggle('in-range', lineInRange(byId(id))); }); }
    // Status line: output format, length and the selected line.
    function showSelection() {
      if (!status) return;
      if (isList()) { status.textContent = sounds.size + ' sound' + (sounds.size === 1 ? '' : 's') + ' in command order' + (outputDoc ? ' · CDP wrote ' + outputEntries().length + ' active lines' : '.'); return; }
      const items = entries().filter(i => sel.has(i.id)), oc = outputChannels();
      const range = targetField() ? ' · CDP sound line ' + ctx.state[targetField()] : lineRangeOn() && active().length ? ' · CDP sound lines ' + (Number(ctx.state[lineFields[0]]) || 1) + '–' + (Number(ctx.state[lineFields[1]]) || active().length) : '';
      const head = (active().length ? 'Output: ' + (oc === 1 ? 'mono' : oc === 2 ? 'stereo' : oc + ' channels') + ' · mix ' + fmt(duration(), 4) + ' s' : 'No lines yet') + range + ' · ';
      if (items.length === 1) {
        const e = items[0].entry;
        const s = soundOf(items[0]);
        status.textContent = head + e.name + (s ? ' (' + infoOf(s) + ')' : '') + ' at ' + fmt(e.time, 5) + ' s · ' + e.strips.map(s => MULTI ? (s.ch + 1) + ':' + s.out + ' ' + fmt(s.level, 4) : (e.strips.length > 1 ? (s.ch ? 'R ' : 'L ') : '') + 'level ' + fmt(s.level, 4) + ' (' + (s.level > 0 ? fmt(dbOf(s.level), 2) : '−∞') + ' dB) pan ' + fmt(s.pan, 4)).join(' · ') + (items[0].kind === 'muted' ? ' · muted' : '');
      } else status.textContent = head + (items.length ? items.length + ' lines selected' : SHOW ? 'Click a block or a row to see its line.' : 'Drag blocks to move them; double-click a block for its values.');
    }
    // Inspector: the fields of one selected line, or a hint.
    function renderInspector() {
      showSelection(); markRows();
      if (!inspector) return;
      const items = entries().filter(i => sel.has(i.id));
      if (SHOW) {
        renderSpeakers();
        inspector.replaceChildren(el('div', {class: 'subtle', text: items.length === 1 ? 'Line ' + (doc.items.indexOf(items[0]) + 1) + ': ' + items[0].raw.trim() + ' · CDP wrote this line; open the mixfile in NEWMIX MULTICHAN to change it.' :
          doc.items.length ? 'The mixfile CDP wrote. Select a block to see its line; open it in NEWMIX MULTICHAN to edit it.' : 'Load the sounds in the order CDP receives them, then Render: CDP writes the mixfile, the page plays it with newmix multichan.'}));
        return;
      }
      if (items.length !== 1) {
        renderSpeakers();
        inspector.replaceChildren(el('div', {class: 'subtle', text: items.length ? items.length + ' lines selected · M mutes or unmutes them, Backspace deletes them, ← → move them by the grid step.' :
          'Select a block to edit its line. Option-drag duplicates, Shift-drag keeps one direction, M mutes, Backspace deletes, ⌘Z undoes.' + (targetField() ? ' Select a block to set the CDP line number (Q).' : lineRangeOn() ? ' Selecting blocks sets the CDP sound-line range (-s / -e).' : opts.output ? '' : ' Option-click the time ruler renders from that time (-s).')}));
        return;
      }
      const it = items[0], e = it.entry, line = doc.items.indexOf(it) + 1;
      // A text field for one word of the line; an invalid value is reported and not written.
      const field = (labelText, word, k, check) => {
        const input = el('input', {type: 'text', value: word, 'aria-label': labelText});
        input.onchange = () => {
          const v = input.value.trim(), problem = check(v);
          if (problem) { input.setCustomValidity(problem); input.reportValidity(); return; }
          input.setCustomValidity(''); const before = text(); setWords(it, [[k, v]]); reparse(it); commit(before);
        };
        return el('label', {}, labelText + ' ', input);
      };
      const levelCheck = v => Number.isFinite(levelOf(v)) && levelOf(v) >= 0 ? '' : 'A gain (0 or more) or a dB value such as -6dB.';
      const panCheck = v => Number.isFinite(panOf(v)) ? '' : 'A number (−1 left, 0 centre, 1 right) or L, C, R.';
      const timeCheck = v => NUM.test(v) && Number(v) >= 0 ? '' : 'A time in seconds, 0 or more.';
      const nameSel = el('select', {'aria-label': 'Sound'}, ...[...new Set([e.name, ...sounds.keys()])].map(n => new Option(n, n, false, n === e.name)));
      nameSel.onchange = () => {
        const s = sounds.get(nameSel.value);
        if (s && s.chans !== e.chans) { status.textContent = nameSel.value + ' has ' + s.chans + ' channels; this line is for ' + e.chans + '.'; nameSel.value = e.name; return; }
        const before = text(); setWords(it, [[0, nameSel.value]]); reparse(it); commit(before);
      };
      const rows = [el('div', {class: 'row'}, el('b', {text: 'Line ' + line}), el('label', {}, 'Sound (name) ', nameSel), field('Entry time (time, s)', e.words[1], 1, timeCheck),
        el('span', {class: 'mono', text: 'chans ' + e.chans}),
        el('label', {}, el('input', {type: 'checkbox', checked: it.kind === 'muted', onchange: ev => mute([it], ev.target.checked)}), ' Muted (; in front)'),
        el('button', {text: 'Duplicate', onclick: () => { const before = text(); duplicateSelected(); commit(before); }}), el('button', {text: 'Delete', onclick: removeSelected}))];
      // Multichannel: one row per route. Standard: one row per level and pan.
      if (MULTI) e.strips.forEach((s, k) => rows.push(el('div', {class: 'row'}, el('span', {class: 'mono', text: 'Route ' + (k + 1)}),
        field('in:out', e.words[s.routeW], s.routeW, v => /^\d+:\d+$/.test(v) && +v.split(':')[0] <= e.chans && +v.split(':')[1] <= doc.outChans && +v.split(':')[0] >= 1 && +v.split(':')[1] >= 1 ? '' : 'in:out with in 1–' + e.chans + ', out 1–' + doc.outChans + '.'),
        field('Level (gain or dB, 0 or more)', e.words[s.levelW], s.levelW, levelCheck),
        el('button', {text: 'Remove', title: 'Remove this route', disabled: e.strips.length < 2, onclick: () => { const before = text(); if (removeRoute(it, k)) commit(before); }}))));
      if (MULTI) rows.push(el('div', {class: 'row'}, el('button', {text: 'Add route', title: 'Route input ' + (routeIn + 1) + ' to the first output it does not reach yet',
        onclick: () => { const used = new Set(e.strips.filter(x => x.ch === Math.min(routeIn, e.chans - 1)).map(x => x.out)), out = Array.from({length: doc.outChans}, (_, i) => i + 1).find(o => !used.has(o));
          if (!out) { status.textContent = 'Input ' + (routeIn + 1) + ' already reaches every output.'; return; }
          const before = text(); addRoute(it, Math.min(routeIn, e.chans - 1), out); commit(before); }}),
        el('span', {class: 'subtle', text: 'Speakers: click one to add or remove a route from the chosen input; drag up or down on a routed speaker to change its level. Click or drag on the circle between speakers to place the input there: CDP routes whole channels only, so the page writes two routes with an equal-power split.'})));
      else if (e.words.length === 4) rows.push(el('div', {class: 'row'}, field('Level (gain or dB, 0 or more' + (e.chans === 2 ? ', both channels' : '') + ')', e.words[3], 3, levelCheck),
        el('span', {class: 'subtle', text: e.chans === 1 ? 'No pan: CDP centres this mono sound (in a stereo mix).' : 'No pans: left to left, right to right.'}),
        el('button', {text: 'Add pan' + (e.chans === 2 ? 's' : ''), onclick: () => { const before = text(); explicitPans(it); commit(before); }})));
      else e.strips.forEach(s => rows.push(el('div', {class: 'row'}, el('span', {class: 'mono', text: e.chans === 2 ? (s.ch ? 'Right' : 'Left') : 'Mono'}),
        field('Level (gain or dB, 0 or more)', e.words[s.levelW], s.levelW, levelCheck),
        field('Pan (−1 left … 1 right, beyond ±1 quieter; L C R)', e.words[s.panW], s.panW, panCheck),
        s.right && /^C/.test(e.words[s.panW]) ? el('span', {class: 'msg', text: 'CDP reads C here as 0.5, not centre.'}) : null)));
      inspector.replaceChildren(...rows);
      renderSpeakers();
    }

    // ---------------- speakers (multichannel): the routes of the selected line on the speaker ring
    const INK = ['#2f7f8a', '#c0602a', '#6a5acd', '#3f8f3f', '#b03a6a', '#8a7a20', '#20708f', '#8f4f20'];
    const inkOf = ch => INK[ch % INK.length];
    // Position of each speaker on the ring; speaker 1 at the top, clockwise.
    function speakerGeom() {
      const w = speakerCanvas.clientWidth, h = speakerCanvas.clientHeight, n = doc.outChans || 0, r = Math.max(0, Math.min(h / 2 - 30, w / 2 - 74));   // room for the dB labels left and right
      const xy = (o, rr = r) => { const a = (o - 1) / n * 2 * Math.PI - Math.PI / 2; return {x: w / 2 + rr * Math.cos(a), y: h / 2 + rr * Math.sin(a)}; };
      return {w, h, n, r, xy};
    }
    const selectedLine = () => { const items = entries().filter(i => sel.has(i.id)); return items.length === 1 ? items[0] : null; };
    // Input selector and ring.
    function renderSpeakers() {
      if (!speakerBox) return;
      const it = selectedLine(), chans = it ? it.entry.chans : 0;
      if (routeIn >= chans) routeIn = 0;
      inBox.replaceChildren(...(it ? ['Input ', ...Array.from({length: chans}, (_, c) => el('label', {style: 'color:' + inkOf(c)},
        el('input', {type: 'radio', name: 'mqIn', value: String(c), checked: c === routeIn, onchange: () => { routeIn = c; renderInspector(); }}), ' ' + (c + 1)))] : []));
      drawSpeakers();
    }
    function drawSpeakers() {
      if (!speakerCanvas) return;
      const box = surface(speakerCanvas); if (!box) return;
      const c = box.ctx, g = speakerGeom(), it = selectedLine(); speakerHits = [];
      c.font = '11px ui-monospace,monospace'; c.textAlign = 'center'; c.textBaseline = 'middle';
      if (!g.n) { c.fillStyle = '#5b6b66'; c.fillText('Set the output channel count', g.w / 2, g.h / 2); return; }
      c.strokeStyle = '#cfd5c8'; c.beginPath(); c.arc(g.w / 2, g.h / 2, g.r, 0, 2 * Math.PI); c.stroke();
      const routes = it ? it.entry.strips.map((s, k) => ({...s, k})) : [];
      for (const s of routes) {   // a line from the centre to each routed speaker, thicker for louder routes
        const p = g.xy(s.out), db = s.level > 0 ? dbOf(s.level) : -96;
        c.globalAlpha = s.ch === routeIn ? 1 : .35; c.strokeStyle = inkOf(s.ch); c.lineWidth = clamp(1 + (db + 40) / 8, 1, 7);
        c.beginPath(); c.moveTo(g.w / 2, g.h / 2); c.lineTo(p.x, p.y); c.stroke();
      }
      c.globalAlpha = 1; c.lineWidth = 1;
      for (let o = 1; o <= g.n; o++) {
        const p = g.xy(o), mine = routes.filter(s => s.out === o), on = mine.some(s => s.ch === routeIn);
        c.fillStyle = on ? inkOf(routeIn) : '#f4f3eb'; c.strokeStyle = '#33494b';
        c.beginPath(); c.arc(p.x, p.y, 11, 0, 2 * Math.PI); c.fill(); c.stroke();
        c.fillStyle = on ? '#fff' : '#20393c'; c.fillText(String(o), p.x, p.y);
        const q = g.xy(o, g.r + 17), lv = mine.find(s => s.ch === routeIn);
        if (lv) { c.fillStyle = '#20393c'; c.textAlign = q.x < g.w / 2 - 6 ? 'right' : q.x > g.w / 2 + 6 ? 'left' : 'center'; c.fillText(lv.level > 0 ? fmt(dbOf(lv.level), 1) + ' dB' : '−∞', q.x, q.y); }
        c.textAlign = 'center';
        mine.filter(s => s.ch !== routeIn).forEach((s, j) => { const d = g.xy(o, g.r - 18 - j * 7); c.fillStyle = inkOf(s.ch); c.beginPath(); c.arc(d.x, d.y, 3, 0, 2 * Math.PI); c.fill(); });
        speakerHits.push({out: o, x: p.x, y: p.y});
      }
      c.fillStyle = '#5b6b66'; c.textAlign = 'left'; c.fillText(it ? 'Line ' + (doc.items.indexOf(it) + 1) + ', input ' + (routeIn + 1) : 'Select one block', 4, g.h - 8);
      speakerCanvas.dataset.geom = JSON.stringify(speakerHits);
    }
    // A click on a speaker adds or removes a route, a vertical drag changes its level.
    function onSpeakerDown(e) {
      if (SHOW) return;
      const it = selectedLine(); if (!it) return;
      const r = speakerCanvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      const h = speakerHits.find(p => Math.hypot(p.x - x, p.y - y) <= 14);
      if (!h) {   // near the ring between speakers: place the input there (two routes, equal-power split)
        const g = speakerGeom(); if (!g.n || Math.abs(Math.hypot(x - g.w / 2, y - g.h / 2) - g.r) > 24) return;
        speakerDrag = {it, place: true, before: text(), raw: it.raw}; speakerCanvas.setPointerCapture(e.pointerId); placeAt(x, y); return;
      }
      const k = it.entry.strips.findIndex(s => s.ch === routeIn && s.out === h.out);
      speakerDrag = {it, out: h.out, k, y0: e.clientY, moved: false, before: text(), raw: it.raw, db0: k >= 0 && it.entry.strips[k].level > 0 ? dbOf(it.entry.strips[k].level) : -96};
      speakerCanvas.setPointerCapture(e.pointerId);
    }
    // CDP routes whole channels to whole outputs (newmix.c: in:out pairs). A place between speakers a and b becomes
    // routes in:a and in:b with levels cos and sin of the fraction × 90° (equal power); near a speaker, one route.
    function placeAt(x, y) {
      const d = speakerDrag, g = speakerGeom(), it = d.it;
      const pos = ((Math.atan2(x - g.w / 2, g.h / 2 - y) / (2 * Math.PI) * g.n) % g.n + g.n) % g.n;   // 0 = speaker 1, clockwise
      const a = Math.floor(pos), f = pos - a, outA = a + 1, outB = (a + 1) % g.n + 1;
      it.raw = d.raw; reparse(it);
      const old = it.entry.strips.filter(s => s.ch === routeIn).flatMap(s => [s.routeW, s.levelW]);
      const lv = v => num(v, 4);
      if (f < .03) addRoute(it, routeIn, outA, '1.0');
      else if (f > .97) addRoute(it, routeIn, outB, '1.0');
      else { addRoute(it, routeIn, outA, lv(Math.cos(f * Math.PI / 2))); addRoute(it, routeIn, outB, lv(Math.sin(f * Math.PI / 2))); }
      if (old.length) removeWords(it, old);
      d.moved = true; if (textArea) textArea.value = text(); drawSpeakers(); draw(); showSelection();
    }
    function onSpeakerMove(e) {
      const d = speakerDrag;
      if (d?.place) { const r = speakerCanvas.getBoundingClientRect(); placeAt(e.clientX - r.left, e.clientY - r.top); return; }
      if (!d || d.k < 0) return;
      const dy = e.clientY - d.y0; if (!d.moved && Math.abs(dy) < 3) return;
      d.moved = true; d.it.raw = d.raw; reparse(d.it);
      const db = clamp(Math.max(d.db0, -60) - dy * .25, -61, 12);
      setLevel(d.it, d.k, db < -60 ? 0 : 10 ** (db / 20));
      if (textArea) textArea.value = text(); drawSpeakers(); draw(); showSelection();
    }
    function onSpeakerUp() {
      const d = speakerDrag; speakerDrag = null; if (!d) return;
      if (!d.moved && !d.place) { if (d.k >= 0) removeRoute(d.it, d.k); else addRoute(d.it, routeIn, d.out); }
      commit(d.before);
    }

    // ---------------- Test, Get level, downloads
    const enc = s => new TextEncoder().encode(s);
    // Files for the engine: only the sounds that the command will read.
    function staged() {
      const out = {};
      if (SHOW) { for (const s of sounds.values()) out['/' + s.name] = s.bytes; return out; }
      if (isList()) { for (const s of sounds.values()) out['/' + s.name] = s.bytes; return out; }
      if (!isEdit()) return out;
      for (const it of active()) { const s = soundOf(it); if (s) out['/' + s.name] = s.bytes; }
      if (replacementOn() && sounds.has(replacementName)) out['/' + replacementName] = sounds.get(replacementName).bytes;
      if (extrasOn) for (const name of extras) if (sounds.has(name)) out['/' + name] = sounds.get(name).bytes;
      return out;
    }
    const mixText = () => { const t = text(); return t.endsWith('\n') ? t : t + '\n'; };
    // Runs submix test or submix getlevel in the worker and shows the printed text; getlevel offers its value as
    // attenuation.
    async function check(kind) {
      if (problem()) { checkBox.hidden = false; checkBox.textContent = problem(); return; }
      checkBox.hidden = false; checkBox.textContent = (kind === 'test' ? 'submix test' : 'submix getlevel 1') + ' …';
      const argv = kind === 'test' ? ['test', PATH] : ['getlevel', '1', PATH];
      try {
        const [out] = await CDP.batch([opts.program || 'submix'], [], {...staged(), [PATH]: enc(mixText())}, null, {custom: 'printed', argv, name: kind + '.txt'}).done;
        const printed = new TextDecoder().decode(out.bytes).replace(/(\d+ min\s+[\d.]+ sec)+/g, '\n').split('\n').map(l => l.trim()).filter(l => l && !/^CDP Release/.test(l)).join('\n');
        lastCheck = printed;
        const children = [el('div', {text: (kind === 'test' ? 'submix test ' : 'submix getlevel 1 ') + basename() + '\n' + printed})];
        const m = printed.match(/NORMALISATION REQUIRED\s*:\s*([\d.]+)/);
        if (m && Number(m[1]) >= 1) children.push(el('div', {class: 'subtle', text: 'The mix does not clip: no attenuation needed.'}));
        else if (m && opts.gainField) children.push(el('button', {text: 'Use ' + num(Number(m[1]), 4) + ' as attenuation (-g)', onclick: () => {
          ctx.state[opts.gainField] = Number(num(Number(m[1]), 4)); ctx.touch(opts.gainField); ctx.markChanged(); ctx.sync(); }}));
        checkBox.replaceChildren(...children);
      } catch (err) { checkBox.textContent = 'CDP: ' + String(err.message).replace(/(\d+ min\s+[\d.]+ sec)+/g, '').trim(); }
    }
    const basename = () => (mixName.value.trim() || PATH.slice(1)).replace(/[^A-Za-z0-9_.()+-]+/g, '_');
    // ZIP with the mixfile, its sounds and the command line to mix it.
    function zip() {
      const name = basename(), stem = name.replace(/\.[^.]*$/, ''), files = {[name]: enc(mixText())};
      for (const s of sounds.values()) if (entries().some(i => i.entry.name === s.name)) files[s.name] = s.bytes;
      files['README.txt'] = enc('Made by the ' + (SHOW ? 'MULTIMIX CREATE' : MULTI ? 'NEWMIX MULTICHAN' : 'SUBMIX MIX') + ' page (CDP Toolbox).\n\n' + name + ' is the mixfile; the sounds it names are in this folder under the same names.\n\nTo mix it, run in this folder:\n  ' +
        (MULTI ? 'newmix multichan ' : 'submix mix ') + name + ' ' + stem + '.wav\n');
      return {name: stem + '.zip', blob: zipFiles(files), files: Object.keys(files)};
    }

    // ---------------- read-only mixfile result (standard SUBMIX)
    function outputZip() {
      if (!outputDoc) return null;
      const name = outputName, stem = name.replace(/\.[^.]*$/, ''), files = {[name]: enc(outputText)};
      const names = [...new Set(outputEntries().map(i => i.entry.name))];
      // Do not guess missing sound names or turn them into different names in the ZIP.
      for (const n of names) if (sounds.has(n)) files[n] = sounds.get(n).bytes;
      const missing = names.filter(n => !sounds.has(n));
      files['README.txt'] = enc('Mixfile written by CDP Toolbox (' + ctx.key + ').\n\n' +
        'To mix it, run in this folder:\n  submix mix ' + name + ' ' + stem + '.wav\n' +
        (missing.length ? '\nLoad these missing sounds under their original names before mixing: ' + missing.join(', ') + '.\n' : ''));
      return {name: stem + '.zip', blob: zipFiles(files), files: Object.keys(files)};
    }
    // Panel for a mixfile written by CDP: read-only text, save, ZIP and "Open in SUBMIX MIX".
    function mountOutput() {
      if (outputPanel || !wrap) return;
      outputArea = el('textarea', {id: 'mqOutput', rows: 8, readonly: true, spellcheck: 'false', 'aria-label': 'Output mixfile (read-only)'});
      droppedBox = el('div', {class: 'mq-dropped', id: 'mqDropped', hidden: true});
      outputMsg = el('div', {class: 'subtle', role: 'status'});
      outputLegend = el('div', {class: 'subtle'});
      outputPanel = el('div', {class: 'mq-output mq-text', hidden: true},
        el('h3', {text: 'Output mixfile (written by CDP)'}),
        outputLegend,
        outputArea, droppedBox,
        el('div', {class: 'controls'},
          el('button', {text: 'Save mixfile', id: 'mqOutputSave', onclick: () => { if (outputDoc) download(outputName, outputText, 'text/plain'); }}),
          el('button', {text: 'Download mixfile + sounds (ZIP)', id: 'mqOutputZip', onclick: () => { const z = outputZip(); if (z) download(z.name, z.blob, 'application/zip'); }}),
          el('button', {text: 'Open in SUBMIX MIX', id: 'mqOpenMix', title: 'Open this mixfile with its sounds in the SUBMIX MIX page (new tab)', onclick: () => {
            if (!outputDoc) return;
            const p = mixPackage('SubmixMix.html', 'mixfile', ctx.key.replace(/^submix/, 'submix ').toUpperCase(), outputName, outputText, outputEntries());
            CDP.package.open(p, outputMsg, 'Opened in SUBMIX MIX (new tab) with ' + (p.missing.length ? 'the loaded sounds. Still to load there: ' + p.missing.join(', ') + '.' : 'its sounds.'));
          }})), outputMsg);
      wrap.append(outputPanel);
    }
    // Any edit removes the shown result, because it no longer belongs to the input.
    function clearOutput() {
      if (opts.clipReport) { clips = []; clipEnd = 0; clipReady = false; clipMode = null; clipSettings = null; updateClipSummary(); }
      if (!outputDoc) return;
      outputDoc = null; outputText = '';
      if (outputPanel) outputPanel.hidden = true;
    }
    // Shows a mixfile written by CDP and reports what CDP dropped or what cannot be mixed.
    function showOutput(t, name = ctx.key + '.mix') {
      outputText = String(t); outputName = cdpName(String(name)).replace(/\.wav$/, '.mix');
      outputDoc = parse(outputText, 'standard');
      mountOutput();
      if (outputPanel) {
        outputPanel.hidden = false; outputArea.value = outputText;
        outputLegend.textContent = isEdit() ? 'Output blocks are drawn over the faint input blocks, joined by sound-line order.' : 'The blocks above show the mixfile CDP wrote from the ordered sounds.';
        // CDP discards comments and muted lines when rewriting. Count occurrences,
        // not just distinct strings, so repeated comments are reported correctly.
        const remaining = new Map();
        for (const it of outputDoc.items) remaining.set(it.raw, (remaining.get(it.raw) || 0) + 1);
        const dropped = (isEdit() ? doc.items : []).filter(it => it.kind === 'comment' || it.kind === 'muted').filter(it => {
          const n = remaining.get(it.raw) || 0;
          if (!n) return true;
          remaining.set(it.raw, n - 1); return false;
        });
        droppedBox.hidden = !dropped.length;
        droppedBox.textContent = dropped.length ? 'Comment and muted lines dropped by CDP:\n' + dropped.map(it => it.raw).join('\n') : '';
        const bad = outputDoc.items.filter(it => it.kind === 'bad');
        const missing = [...new Set(outputEntries().map(it => it.entry.name).filter(n => !sounds.has(n)))];
        const incompatible = outputEntries().filter(it => soundOf(it) && soundOf(it).chans !== it.entry.chans);
        const rates = new Set(outputEntries().map(it => soundOf(it)?.rate).filter(Boolean));
        outputMsg.textContent = [
          ...(bad.length ? ['CDP wrote ' + bad.length + ' line(s) the standard mixfile parser cannot read. The original text is available for inspection.'] : []),
          ...(missing.length ? ['Missing from the ZIP: ' + missing.join(', ') + '.'] : []),
          ...(incompatible.length ? ['CDP wrote ' + incompatible.length + ' line(s) whose channel count does not match the loaded sound. Correct them in SUBMIX MIX before mixing.'] : []),
          ...(rates.size > 1 ? ['Output names sounds with different sample rates. Match their sample rates before mixing.'] : []),
          'Open in SUBMIX MIX takes the mixfile and its loaded sounds.'
        ].join(' ');
      }
      zoom = null; yzoom = null;
      draw(); showSelection();
    }
    // Text from the Data files panel.
    function loadText(file, t) {
      if (file !== PATH) return;
      if (!isEdit()) return;
      sel.clear(); free.clear(); zoom = null; yzoom = null; setText(t);
      return 'Mixfile loaded';
    }
    // The clipping report is text, not an audio analysis invented by the page. Keep exact CDP times,
    // including its limitations (SUBMIX-013/014, dev/submix/newmix1.c).
    function setClips(t) {
      clips = [...String(t).matchAll(/^\s*Clip at time ([\d.]+) secs\s*:/gm)].map(m => Number(m[1])).filter(Number.isFinite);
      clipEnd = clips.reduce((max, t) => Math.max(max, t), 0);
      clipMode = ctx.mode; clipSettings = [ctx.state.start, ctx.state.end]; clipReady = true; zoom = null;
      updateClipSummary(); draw();
    }
    function updateClipSummary() {
      if (!clipSummary) return;
      clipSummary.hidden = !showClips();
      if (showClips()) clipSummary.textContent = clips.length
        ? clips.length + ' reported clipping location(s), red ticks at CDP’s reported times. See Engine notes.'
        : 'CDP wrote no clipping locations. A clip reaching the final sample may be omitted.';
    }

    // ---------------- problems
    // Checks for the second sound list.
    function extraProblem() {
      if (!extrasOn) return '';
      const a = active();
      if (modelExtras && extras.length !== a.length) return 'MODEL needs exactly ' + a.length + ' replacement sound(s), one per active sound line; ' + extras.length + ' queued.';
      if (!extras.length) return 'Queue at least one sound to append (sndfile1).';
      for (let i = 0; i < extras.length; i++) {
        const n = extras[i], s = sounds.get(n);
        if (!s) return 'Load the queued sound ' + n + '.';
        if (RESERVED.test(n)) return 'Rename ' + n + ' (reserved output name).';
        if (modelExtras && a[i].entry.chans !== s.chans) return 'MODEL sound line ' + (i + 1) + ': ' + n + ' has ' + s.chans + ' channel(s); the line requires ' + a[i].entry.chans + '.';
        if (!modelExtras && s.chans !== 1 && s.chans !== 2) return n + ' has ' + s.chans + ' channels: ADDTOMIX accepts mono and stereo sounds only.';
      }
      return '';
    }
    // First reason why CDP would refuse the input, or ''. The checks differ by role.
    function problem() {
      if (SHOW) {
        if (order.length < 2) return 'Load two or more sounds: MULTIMIX CREATE needs at least two (CDP: “Insufficient input files”).';
        const bad = order.find(n => RESERVED.test(n)); if (bad) return 'Rename ' + bad + ' (the render writes out.wav).';
        const rates = new Set(order.map(n => sounds.get(n).rate));
        if (rates.size > 1) return 'All sounds in a mix must have the same sample rate: ' + [...rates].join(', ') + ' Hz.';
        return '';
      }
      if (isList()) {
        if (!sounds.size) return 'Load sounds for the ordered list.';
        if (opts.minSounds && sounds.size < opts.minSounds) return 'Load at least ' + opts.minSounds + ' sounds (CDP requires this many input files).';
        for (const s of sounds.values()) {
          if (s.chans !== 1 && s.chans !== 2) return s.name + ' has ' + s.chans + ' channels: SUBMIX accepts mono and stereo sounds only.';
          if (RESERVED.test(s.name)) return 'Rename ' + s.name + ' (reserved output name).';
          if (opts.searchTimes) { const issue = searchProblem(s); if (issue) return issue; }
        }
        const rates = new Set([...sounds.values()].map(s => s.rate));
        if (rates.size > 1) return 'All sounds in a mix must have the same sample rate (CDP): ' + [...rates].join(', ') + ' Hz.';
        return '';
      }
      if (!isEdit()) return '';
      const bad = doc.items.findIndex(i => i.kind === 'bad');
      if (bad >= 0) return 'Mixfile line ' + (bad + 1) + ': ' + doc.items[bad].error + '.';
      if (MULTI && !doc.outChans) return 'The multichannel mixfile needs its first line: the output channel count (1–64).';
      const a = active();
      if (!a.length) return entries().length ? 'Every line is muted: unmute a line to render.' : 'Add sounds to the maquette (Load sounds, then drag or Add), or load a mixfile.';
      // Names CDP can read, then sounds present, channel counts, sample rates.
      for (const it of a) {
        const n = it.entry.name, line = doc.items.indexOf(it) + 1;
        if (n.includes('/') || n.includes('\\')) return 'Mixfile line ' + line + ': ' + n + ' names a folder. The page keeps each sound under its bare file name; write ' + n.split(/[\\/]/).pop() + '.';
        if (!/^[\x21-\x7e]+$/.test(n)) return 'Mixfile line ' + line + ': CDP cannot read the name ' + n + ' (only plain letters, digits and _ . ( ) + -).';
        if (!/\.[A-Za-z0-9]+$/.test(n)) return 'Mixfile line ' + line + ': CDP needs a file extension in the name (' + n + ').';
        if (RESERVED.test(n)) return 'Mixfile line ' + line + ': rename ' + n + ' (the render writes out.wav).';
      }
      const missing = [...new Set(a.filter(i => !soundOf(i)).map(i => i.entry.name))];
      if (missing.length) return 'Load the sound' + (missing.length > 1 ? 's' : '') + ' the mixfile names: ' + missing.join(', ') + '.';
      for (const it of a) {
        const s = soundOf(it);
        if (s.chans !== it.entry.chans) return 'Mixfile line ' + (doc.items.indexOf(it) + 1) + ': ' + s.name + ' has ' + s.chans + ' channel' + (s.chans > 1 ? 's' : '') + ', the line says ' + it.entry.chans + '.';
      }
      const rates = new Set(a.map(i => soundOf(i).rate));
      if (rates.size > 1) return 'All sounds in a mix must have the same sample rate (CDP): ' + [...rates].join(', ') + ' Hz.';
      return extraProblem();
    }

    // ---------------- mount
    // Builds the editor: file fields, view controls, canvas, tables, text, buttons.
    function mount(holder) {
      if (!document.getElementById('mqStyle')) document.head.append(el('style', {id: 'mqStyle', text: CSS}));
      const soundsInput = el('input', {type: 'file', id: 'mqSounds', multiple: true, accept: '.wav,.wave,audio/wav', 'aria-label': 'Load sounds'});
      soundsInput.onchange = async ev => { const files = [...ev.target.files]; ev.target.value = ''; const added = await loadFiles(files); status.textContent = 'Loaded ' + added.join(', ') + '.'; };
      const mixInput = el('input', {type: 'file', id: 'mqMixfile', accept: '.mix,.mmx,.txt,text/plain', 'aria-label': 'Load mixfile'});
      mixInput.onchange = async ev => { const f = ev.target.files[0]; ev.target.value = ''; if (!f) return; mixName.value = f.name; sel.clear(); free.clear(); zoom = null; setText(await f.text()); };
      viewBox = el('span', {class: 'mq-views', role: 'radiogroup', 'aria-label': 'Maquette view'}, 'View ',
        ...VIEWS.map(([v, l]) => el('label', {}, el('input', {type: 'radio', name: 'mqView', value: v, checked: v === view, onchange: () => { view = v; yzoom = null; draw(); }}), ' ' + l)));
      contentSel = el('select', {'aria-label': 'Block content'}, new Option('Waveform', 'wave'), new Option('Spectrum', 'spectrum'), new Option('None', 'none'));
      contentSel.onchange = () => { content = contentSel.value; draw(); };
      gridSel = el('select', {'aria-label': 'Time grid'}, new Option('off', '0'), ...['0.01', '0.05', '0.1', '0.25', '0.5', '1'].map(g => new Option(g + ' s', g)));
      edgeSnap = el('input', {type: 'checkbox'}); panSnap = el('input', {type: 'checkbox'});
      expandBtn = el('button', {text: 'Expand', title: 'Fill the window (Esc returns)', onclick: () => setFull(!wrap.classList.contains('mq-full'))});
      canvas = el('canvas', {class: 'mq-canvas', id: 'mqCanvas', tabindex: '0', role: 'application', 'aria-label': 'Maquette: sound blocks of the mixfile. x is time.'});
      canvas.onpointerdown = onDown; canvas.onpointermove = onMove; canvas.onpointerup = onUp; canvas.onlostpointercapture = onUp;
      canvas.onkeydown = onKey; canvas.addEventListener('wheel', onWheel, {passive: false});
      canvas.ondblclick = () => inspector.querySelector('input,select')?.focus();
      canvas.ondragover = ev => ev.preventDefault();
      // Dropping a sound from the table, or WAV files, on the maquette adds lines there.
      canvas.ondrop = async ev => {
        ev.preventDefault(); const p = pos(ev), f = frame(), t = snapTime(T(f, p.x), new Set()), y = V(f, p.y);
        const name = ev.dataTransfer.getData('text/x-cdp-sound');
        if (name && isEdit() && !SHOW) { addSound(name, t, y); return; }
        const files = [...ev.dataTransfer.files].filter(x => /\.wave?$/i.test(x.name)); if (!files.length) return;
        if (SHOW) { await loadFiles(files); return; }
        const added = await loadFiles(files); let at = t;
        if (!isEdit()) return;
        for (const n of added) { addSound(n, at, y); at += sounds.get(n).d; }
      };
      // Grip under the maquette for its height.
      const grip = el('div', {id: 'mqGrip', role: 'separator', tabindex: '0', 'aria-orientation': 'horizontal', 'aria-label': 'Height of the maquette: drag, or use the arrow keys'});
      const setHeight = hpx => { height = clamp(Math.round(hpx), 160, 1400); wrap.style.setProperty('--mq-h', height + 'px'); draw(); };
      grip.onpointerdown = ev => { grip.setPointerCapture(ev.pointerId); const y0 = ev.clientY, h0 = height; grip.onpointermove = m => setHeight(h0 + m.clientY - y0); };
      grip.onpointerup = grip.onlostpointercapture = () => { grip.onpointermove = null; };
      grip.onkeydown = ev => { if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); setHeight(height + (ev.key === 'ArrowDown' ? 20 : -20)); } };
      lineList = el('div', {class: 'mq-list', id: 'mqLines'}); soundList = el('div', {class: 'mq-list', id: 'mqPool'});
      let extraPanel = null;
      if (extrasOn) {
        const extraInput = el('input', {type: 'file', id: 'mqExtraSounds', multiple: true, accept: '.wav,.wave,audio/wav', 'aria-label': modelExtras ? 'Load replacement sounds' : 'Load sounds to append'});
        extraInput.onchange = async ev => { const files = [...ev.target.files]; ev.target.value = ''; const added = await loadFiles(files, {extra: true}); status.textContent = 'Loaded ' + added.join(', ') + '.'; };
        extrasList = el('div', {class: 'mq-list', id: 'mqExtras'});
        extraPanel = el('div', {class: 'mq-edit-only'}, el('div', {class: 'controls'},
          el('label', {class: 'button'}, modelExtras ? 'Load replacement sounds' : 'Load sounds to append', extraInput),
          el('button', {text: 'Clear list', title: 'Clear the command list without removing loaded sounds', onclick: () => { extras = []; clearOutput(); refresh(); }})),
          extrasList);
      }
      status = el('div', {class: 'mq-status', role: 'status', id: 'mqStatus'});
      if (opts.clipReport) clipSummary = el('div', {id: 'mqClipSummary', class: 'mq-status', role: 'status', hidden: true, style: 'color:var(--d-orange,#a12727)'});
      inspector = el('div', {class: 'mq-inspector', id: 'mqInspector'});
      // Multichannel only: speaker ring and output channel count.
      if (MULTI) {
        speakerCanvas = el('canvas', {class: 'mq-speakers paper-plot', id: 'mqSpeakers', role: 'application', 'aria-label': 'Speakers: routes of the selected line'});
        speakerCanvas.onpointerdown = onSpeakerDown; speakerCanvas.onpointermove = onSpeakerMove; speakerCanvas.onpointerup = onSpeakerUp; speakerCanvas.onlostpointercapture = onSpeakerUp;
        inBox = el('div', {class: 'mq-in', role: 'radiogroup', 'aria-label': 'Input channel to route'});
        speakerBox = el('div', {class: 'mq-speakerbox'}, inBox, speakerCanvas);
        new ResizeObserver(() => drawSpeakers()).observe(speakerCanvas);
        outsInput = el('input', {type: 'number', id: 'mqOuts', min: '1', max: '64', step: '1', value: String(doc.outChans || 8), 'aria-label': 'Output channels (first line of the mixfile)'});
        outsInput.onchange = () => { const n = Number(outsInput.value); if (Number.isInteger(n) && n >= 1 && n <= 64) setOutChans(n); else outsInput.value = String(doc.outChans || ''); };
      }
      textArea = el('textarea', {id: 'mqText', rows: 10, spellcheck: 'false', 'aria-label': 'Mixfile text', readOnly: SHOW});
      // Typing is applied after 250 ms; one burst of typing is one undo step.
      let pending = null, burst = null;
      textArea.oninput = () => { if (burst === null) burst = text(); clearTimeout(pending); pending = setTimeout(() => { const before = burst; burst = null; setText(textArea.value, {keepUndo: true, fromTextArea: true}); if (before !== text()) { undo.push(before); redo.length = 0; } }, 250); };
      errors = el('div', {class: 'mq-errors', role: 'alert'});
      checkBox = el('div', {class: 'mq-check', id: 'mqCheck', hidden: true});
      mixName = el('input', {id: 'mqName', value: SHOW ? 'multimix.mmx' : PATH.slice(1), size: 16, 'aria-label': 'Mixfile name'});
      const zoomBtn = (t, f) => el('button', {text: t, onclick: f});
      wrap = el('div', {class: 'maquette'},
        el('h3', {text: SHOW ? 'Sounds and the mixfile CDP writes (maquette, read-only)' : 'Mixfile editor (maquette)'}),
        el('div', {class: 'controls'}, ...(SHOW ? [el('label', {class: 'button'}, 'Load sounds', soundsInput), viewBox, el('label', {}, 'Blocks ', contentSel)] : [
          ...(MULTI ? [el('label', {}, 'Output channels ', outsInput)] : []), el('label', {class: 'button'}, 'Load sounds', soundsInput), el('label', {class: 'button mq-edit-only'}, 'Load mixfile', mixInput),
          el('button', {class: 'mq-edit-only', text: 'New mixfile', onclick: () => { sel.clear(); free.clear(); setText(MULTI ? (doc.outChans || 8) + '\n' : ''); }}),
          viewBox, el('label', {}, 'Blocks ', contentSel), el('label', {class: 'mq-edit-only'}, 'Time grid ', gridSel), el('label', {class: 'mq-edit-only'}, edgeSnap, ' Snap to block edges'),
          ...(MULTI ? [] : [el('label', {class: 'mq-edit-only'}, panSnap, ' Snap pan to L C R')])]),
          zoomBtn('−', () => { const f = frame(), m = (f.t0 + f.t1) / 2, s = (f.t1 - f.t0); setZoom(m - s, m + s); }),
          zoomBtn('+', () => { const f = frame(), m = (f.t0 + f.t1) / 2, s = (f.t1 - f.t0) / 4; setZoom(m - s, m + s); }),
          zoomBtn('Fit', () => { zoom = null; draw(); }),
          el('span', {class: 'mq-vzoom', title: 'Vertical zoom (also Option + scroll wheel; drag the left margin to scroll up and down)'}, 'Height ',
            zoomBtn('−', () => { const [u0, u1] = yz(), m = (u0 + u1) / 2, h = u1 - u0; setYZoom(m - h, m + h); }),
            zoomBtn('+', () => { const [u0, u1] = yz(), m = (u0 + u1) / 2, h = (u1 - u0) / 4; setYZoom(m - h, m + h); }),
            el('button', {id: 'mqFitHeight', text: 'Fit', title: 'Zoom the height so every block fills it', onclick: fitHeight})), expandBtn),
        canvas, grip, status, clipSummary, inspector, el('div', {class: 'mq-lists' + (MULTI ? ' mq-lists3' : '')}, lineList, soundList, ...(MULTI ? [speakerBox] : [])), extraPanel,
        el('div', {class: 'mq-text mq-edit-only'}, el('h3', {text: SHOW ? 'Mixfile (as CDP wrote it)' : 'Mixfile (CDP text, sent to CDP as written)'}),
          el('div', {class: 'controls'}, el('label', {}, 'Name ', mixName),
            el('button', {text: 'Save mixfile', onclick: () => download(basename(), mixText(), 'text/plain')}),
            el('button', {id: 'mqZip', text: 'Download mixfile + sounds (ZIP)', onclick: () => { const z = zip(); download(z.name, z.blob, 'application/zip'); }}),
            ...(SHOW ? [el('button', {id: 'mqOpen', text: 'Open in NEWMIX MULTICHAN', title: 'Edit this mixfile with its sounds in the NEWMIX MULTICHAN page (new tab)', onclick: openInNewmix})] : []),
            ...(MULTI || opts.inspectButtons === false ? [] : [el('button', {id: 'mqTest', text: 'Test (submix test)', onclick: () => check('test')}),
              el('button', {id: 'mqLevel', text: 'Get level (submix getlevel 1)', onclick: () => check('getlevel')})])),
          textArea, errors, checkBox));
      wrap.style.setProperty('--mq-h', height + 'px');
      holder.append(wrap);
      if (opts.output) mountOutput();
      updateRole();
      document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && wrap.classList.contains('mq-full')) setFull(false); });
      new ResizeObserver(() => draw()).observe(canvas);
      // The playback cursor follows the result player.
      player = document.getElementById('outAudio');
      const tick = () => { draw(); if (playing) requestAnimationFrame(() => setTimeout(tick, 33)); };   // at most ~30 frames a second, only while playing
      player?.addEventListener('play', () => { playing = 1; tick(); });
      for (const ev of ['pause', 'ended']) player?.addEventListener(ev, () => { playing = 0; draw(); });
      refresh();
    }
    // A mixfile and every loaded sound it names, for another mixfile page (CDP.package). refs: name in the mixfile → sound.
    function mixPackage(page, type, from, name, value, items) {
      const names = [...new Set(items.map(i => i.entry.name))], held = names.filter(n => sounds.has(n)), id = n => 's' + held.indexOf(n);
      return CDP.package.make({from: {key: ctx.key, mode: ctx.mode, title: from}, to: {page, mode: null},
        files: [{id: 'mix', name, type, bytes: enc(value), refs: Object.fromEntries(held.map(n => [n, id(n)]))},
          ...held.map(n => ({id: id(n), name: sounds.get(n).file, type: 'sound', bytes: sounds.get(n).bytes}))],
        inputs: [{slot: 'mixfile', file: 'mix'}], missing: names.filter(n => !sounds.has(n))});
    }
    function openInNewmix() {
      if (!entries().length) { status.textContent = 'Render first: CDP writes the mixfile.'; return; }
      return CDP.package.open(mixPackage('NewmixMultichan.html', 'mixfile-multichannel', 'MULTIMIX CREATE', basename(), mixText(), entries()), status, 'Opened in NEWMIX MULTICHAN (new tab) with its sounds.');
    }
    // Files handed over by another page.
    async function receivePackage(p) {
      const slot = p.inputs.find(i => i.slot === 'mixfile'), mix = slot && p.files.find(f => f.id === slot.file);
      if (!mix || !isEdit() || SHOW) { status.textContent = 'This page cannot use the files from ' + p.from.title + '.'; return; }
      const refs = Object.entries(mix.refs || {}).map(([name, id]) => [name, p.files.find(f => f.id === id)]);
      await loadFiles(refs.map(([name, f]) => new File([f.bytes], name)));
      for (const [name, f] of refs) { const x = sounds.get(name); if (x) x.file = f.name; }
      mixName.value = mix.name; sel.clear(); free.clear(); zoom = null; setText(new TextDecoder().decode(mix.bytes));
      const missing = [...new Set(entries().map(i => i.entry.name))].filter(n => !sounds.has(n));
      status.textContent = missing.length ? 'Mixfile handed over from ' + p.from.title + '. Not loaded on that page: ' + missing.join(', ') + '.' : 'Mixfile and sounds handed over from ' + p.from.title + '.';
    }
    // Shows the parts that belong to the current role; a change of role starts clean.
    function updateRole() {
      if (!wrap || lastRole === role()) return;
      if (lastRole !== undefined) { clearOutput(); sel.clear(); zoom = null; yzoom = null; }
      lastRole = role();
      wrap.hidden = lastRole === 'none';
      for (const node of wrap.querySelectorAll('.mq-edit-only')) node.hidden = !isEdit();
      inspector.hidden = lineList.hidden = !isEdit();
      renderPool(); renderInspector(); draw();
    }
    function setFull(on) { wrap.classList.toggle('mq-full', on); expandBtn.textContent = on ? 'Back to page' : 'Expand'; draw(); }

    // Interface of the module: page methods, then functions for the tests and other modules.
    return {
      mount,
      idleStatus: () => problem() ? '' : 'Ready to render.',
      problem,
      inputFiles: staged,
      stagedPaths: () => new Set(Object.keys(staged())),
      argument(tables, part) {
        if (part === 'replacement') return replacementOn() && replacementName ? replacementName : [];
        if (part === 'extras') return extrasOn ? extraNames() : [];
        if (isList()) {
          if (opts.listFile) { tables[opts.listFile] = soundListText(); return opts.listFile; }
          return orderedNames();
        }
        if (!isEdit()) return []; tables[PATH] = mixText(); return PATH;
      },
      rendered(data) {
        if (opts.output && data?.out) { showOutput(new TextDecoder().decode(data.out), opts.outputName || ctx.key + '.mix'); return 'Rendered · ' + outputEntries().length + ' mixfile lines'; }
        if (opts.clipReport && data?.out) {
          if (ctx.mode === 2 || ctx.mode === 3) setClips(new TextDecoder().decode(data.out));
          else { clips = []; clipEnd = 0; clipReady = false; updateClipSummary(); draw(); }
        }
        playOffset = Math.max(Number(ctx.state.start) || 0, firstEntry());
      },
      update() { if (opts.role) updateRole();
        if (opts.replacement && replacementOn() !== lastReplacementOn) { lastReplacementOn = replacementOn(); renderPool(); }
        if (opts.lines || opts.lineTarget) { markRows(); showSelection(); draw(); }
        if (opts.panCurve || opts.panBand) draw(); if (opts.clipReport) { updateClipSummary(); draw(); }
        if (opts.gridMarkers) {
          const grid = JSON.stringify(gridMarkers()); if (lastGrid !== grid) { clearOutput(); lastGrid = grid; zoom = null; }
          draw();
        }
      },
      loadText, showOutput, clearOutput, outputZip, get outputText() { return outputText; }, get outputDoc() { return outputDoc; },
      clippingTimes: () => showClips() ? clips.slice() : [],
      orderedNames, reorderSound, setSearchTimes, soundListText, gridMarkers, setReplacement, replacementName: () => replacementName,
      extraNames, queueExtra, moveExtra, removeExtra,
      save: () => ({maquette: {text: text(), name: mixName?.value, view, content, height, yzoom, grid: gridSel?.value, free: doc.items.map(i => free.has(i.id) ? free.get(i.id) : null), ...(opts.searchTimes ? {searchTimes: Object.fromEntries(searchTimes)} : {}), ...(opts.replacement ? {replacementName} : {}), ...(extrasOn ? {extraNames: extraNames()} : {})}}),
      restore(p) {
        const m = p.maquette; if (!m || typeof m.text !== 'string') return;
        clearOutput();
        sel.clear(); free.clear(); doc = parse(m.text, FORMAT);
        if (opts.replacement) replacementName = typeof m.replacementName === 'string' ? m.replacementName : '';
        if (extrasOn) extras = Array.isArray(m.extraNames) ? m.extraNames.filter(n => typeof n === 'string') : [];
        if (opts.searchTimes) {
          searchTimes.clear();
          for (const [name, pair] of Object.entries(m.searchTimes || {}))
            if (Array.isArray(pair) && pair.length === 2) searchTimes.set(name, pair);
        }
        (m.free || []).forEach((y, k) => { if (typeof y === 'number' && doc.items[k]) free.set(doc.items[k].id, y); });
        if (VIEWS.some(v => v[0] === m.view)) view = m.view;
        if (['wave', 'spectrum', 'none'].includes(m.content)) content = m.content;
        if (Number.isFinite(m.height)) height = clamp(m.height, 160, 1400);
        yzoom = Array.isArray(m.yzoom) && m.yzoom.length === 2 && m.yzoom.every(Number.isFinite) && m.yzoom[1] > m.yzoom[0] ? m.yzoom : null;
        if (wrap) {
          wrap.style.setProperty('--mq-h', height + 'px'); viewBox.querySelectorAll('input').forEach(r => { r.checked = r.value === view; });
          contentSel.value = content; if (m.grid !== undefined) gridSel.value = m.grid; if (m.name) mixName.value = m.name;
        }
        refresh();
      },
      // tests and other modules
      setText: t => setText(t), get text() { return text(); }, get doc() { return doc; }, duration, outputChannels, loadFiles, zip,
      sounds: () => [...sounds.values()].map(s => ({name: s.name, file: s.file, chans: s.chans, d: s.d, rate: s.rate})),
      select(ids) { sel.clear(); ids.forEach(i => sel.add(i)); selectionToFields(); renderInspector(); draw(); },
      yzoom: () => yzoom, setYZoom, fitHeight,
      order: () => order.slice(), showMixfile(t) { sel.clear(); free.clear(); setText(t, {keepUndo: true}); }, openInNewmix, receivePackage,
      setView(v) { view = v; yzoom = null; viewBox.querySelectorAll('input').forEach(r => { r.checked = r.value === v; }); draw(); },
      get check() { return lastCheck; }, undo: () => doUndo(true), redo: () => doUndo(false)
    };
  };
})();
