// EXTEND SEQUENCE · definition for cdp-lib
// CDP: extend sequence infile outfile sequence-file attenuation
//      sequence-file: rows of output-time  transposition (semitones)  gain.
// One source, transposed by playback speed: a bar's length is the transposed source duration.
// Ported from the single-file Sequence editor (SEQUENCE2 uses the bank score editor, CDP.score).
(function () {
  const {$, el, clamp, line, surface} = CDP.util;
  const round = v => Number(v.toFixed(9)), seconds = v => Number.isFinite(v) ? round(v) + ' s' : '';
  const positive = v => Number.isFinite(v) && v > 0, inRange = (v, a, b) => Number.isFinite(v) && v >= a && v <= b;
  const validAxis = r => Array.isArray(r) && r.length === 2 && r.every(v => inRange(v, -48, 48)) && r[0] < r[1];
  // Checks one event against CDP's limits.
  function rowError({t, pitch, gain}) {
    if (!Number.isFinite(t) || t < 0) return 'Use a non-negative output time.';
    if (!inRange(pitch, -48, 48)) return 'Transposition must be between −48 and +48 semitones.';
    if (!Number.isFinite(gain) || gain < 0) return 'Event gain must be zero or greater.';
    return '';
  }
  // CDP text parsing uses decimal numerals. Expand scientific notation before serializing.
  function decimal(n) {
    const [m, k] = String(n).split('e'); if (k === undefined) return m;
    const digits = m.replace(/[-.]/g, ''), pos = m.replace('-', '').split('.')[0].length + Number(k);
    const number = pos <= 0 ? '0.' + '0'.repeat(-pos) + digits : pos >= digits.length ? digits + '0'.repeat(pos - digits.length) : digits.slice(0, pos) + '.' + digits.slice(pos);
    return n < 0 ? '-' + number : number;
  }
  // MODULE: Sequence editor. The events of SEQUENCE by time and transposition, with a table and the score file.
  CDP.modules.sequenceEditor = function (ctx) {
    let score = [], selected = null, serial = 0, span = 4, unit = 's', bpm = 60, axis = [-12, 12], atten = 1, pendingSpan = 0;
    let fresh = false, queuedAudition = null, drag = null;
    const src = () => ctx.source, factor = () => unit === 'b' ? bpm / 60 : 1, note = m => { $('feedback').textContent = m; };
    const durationOf = e => src().d * 2 ** (-e.pitch / 12);
    const tableRows = new Map();
    function nextId() { let id; do { id = 'event-' + (++serial); } while (score.some(e => e.id === id)); return id; }
    // Checks CDP's limit on the number of samples.
    function capacityError(events) {
      if (!src()) return '';
      for (const e of events) if ((e.t + durationOf(e)) * src().rate * src().channels >= 2147483647) return 'This score exceeds the CDP sample limit for the loaded WAV.';
      return '';
    }
    function changed() { fresh = false; queuedAudition = null; ctx.markChanged(); }
    // Selects an event and shows its values.
    function select(id) {
      selected = score.find(e => e.id === id) ?? null;
      $('eventSelect').value = selected?.id ?? '';
      if (selected) { $('eventTime').value = round(selected.t * factor()); $('pitch').value = selected.pitch; $('gain').value = selected.gain; }
      $('apply').disabled = $('remove').disabled = !selected;
      for (const [k, {row}] of tableRows) row.setAttribute('aria-selected', String(k === selected?.id));
      ctx.update(); drawTimeline();
    }
    // Updates all controls from the data.
    function sync() {
      $('span').value = round(span * factor()); $('unit').value = unit; $('bpm').value = bpm;
      $('pitchLow').value = axis[0]; $('pitchHigh').value = axis[1]; $('atten').value = atten;
      $('eventSelect').replaceChildren(...score.map((e, i) => new Option(String(i + 1), e.id)));
      $('clear').disabled = $('saveScore').disabled = !score.length;
      let end = 0, hidden = 0;
      for (const e of score) { if (src()) end = Math.max(end, e.t + durationOf(e)); if (e.t > span || e.pitch < axis[0] || e.pitch > axis[1]) hidden++; }
      $('extentInfo').textContent = score.length + ' event' + (score.length === 1 ? '' : 's') + (score.length && src() ? ' · End ≈ ' + seconds(round(end * 1000) / 1000) : '') + (hidden ? ' · ' + hidden + ' outside view' : '');
      refreshRows(); select(selected?.id);
    }
    function commit(list, id) { score = list.sort((a, b) => a.t - b.t); selected = score.find(e => e.id === id) ?? null; note(''); changed(); sync(); }
    // Adds or changes an event, if it is valid.
    function write(t, pitch, gain, id = null) {
      const event = {t, pitch, gain, id: id ?? nextId()}, msg = rowError(event);
      if (msg) { note(msg); return false; }
      commit(id ? score.map(e => e.id === id ? event : e) : [...score, event], event.id); return true;
    }
    function removeSelected() { if (!selected) return; const i = score.indexOf(selected), list = score.filter(e => e !== selected); commit(list, list[Math.min(i, list.length - 1)]?.id); }
    // Builds one table row.
    function makeRow(id) {
      const row = el('tr'), cells = [], button = el('button'), label = el('td'); label.append(button); row.append(label);
      button.onclick = () => select(id);
      for (const [key, title] of [['t', 'Output seconds'], ['pitch', 'Semitones'], ['gain', 'Gain']]) {
        const cell = el('td'), input = el('input', {type: 'number', step: 'any', 'aria-label': title});
        if (key === 'pitch') { input.min = -48; input.max = 48; } else input.min = 0;
        input.onfocus = () => select(id);
        input.onchange = () => { const current = score.find(e => e.id === id); if (!current) return; const edited = {...current, [key]: input.valueAsNumber}; if (!write(edited.t, edited.pitch, edited.gain, id)) input.value = current[key]; };
        cell.append(input); row.append(cell); cells.push(input);
      }
      return {row, button, cells};
    }
    // Adds and removes table rows so that they match the events.
    function refreshRows() {
      if (!$('scorePanel').open) return;
      const body = $('rows'), ids = new Set(score.map(e => e.id));
      for (const [id, {row}] of tableRows) if (!ids.has(id)) { row.remove(); tableRows.delete(id); }
      score.forEach((e, i) => {
        if (!tableRows.has(e.id)) tableRows.set(e.id, makeRow(e.id));
        const {row, button, cells} = tableRows.get(e.id); button.textContent = i + 1;
        [e.t, e.pitch, e.gain].forEach((v, j) => { if (cells[j].value === '' || cells[j].valueAsNumber !== v) cells[j].value = v; });
        if (body.children[i] !== row) body.insertBefore(row, body.children[i] ?? null);
        row.setAttribute('aria-selected', String(e.id === selected?.id));
      });
    }
    const scoreText = () => score.map(e => [e.t, e.pitch, e.gain].map(decimal).join(' ')).join('\n') + '\n';
    // Reads a score file: time, transposition and gain on each line.
    function importScore(text) {
      const list = []; let lineNo = 0;
      for (const raw of text.split(/\r?\n/)) {
        lineNo++; const ln = raw.trim(); if (!ln || ln.startsWith(';')) continue;
        const words = ln.split(/\s+/);
        if (words.length !== 3 || words.some(x => !/^[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?$/i.test(x))) throw Error('Line ' + lineNo + ' needs three numbers: output seconds, semitones, gain.');
        const [t, pitch, gain] = words.map(Number), e = {id: nextId(), t, pitch, gain};
        const msg = rowError(e); if (msg) throw Error('Line ' + lineNo + ' · ' + msg);
        if (list.length && t < list.at(-1).t) throw Error('Line ' + lineNo + ' starts before the preceding event.');
        list.push(e);
      }
      if (!list.length) throw Error('Enter at least one score row.');
      span = Math.max(span, list.at(-1).t);
      for (const e of list) axis = [Math.min(axis[0], e.pitch), Math.max(axis[1], e.pitch)];
      commit(list, list[0].id);
    }
    const run = fn => { try { fn(); } catch (err) { note(err.message); } };
    // A file field; a newer choice cancels an older one.
    function fileInput(id, fn) {
      let ticket = 0;
      $(id).onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; const n = ++ticket; try { const text = await f.text(); if (n === ticket) fn(text); } catch (err) { if (n === ticket) note(err.message); } };
    }
    const download = (name, content, type) => { const a = el('a', {href: URL.createObjectURL(new Blob([content], {type})), download: name}); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
    // Fills the grid menu for seconds or beats.
    function gridOptions(value) {
      const values = unit === 's' ? [.01, .05, .1, .25, .5, 1, 2, 5] : [.125, 1 / 6, .25, 1 / 3, .5, 2 / 3, 1, 2, 4];
      const fractions = new Map([[1 / 6, '1/6'], [1 / 3, '1/3'], [2 / 3, '2/3']]);
      $('grid').replaceChildren(...values.map(v => new Option(fractions.get(v) ?? v, String(v))));
      $('grid').value = String(values.includes(value) ? value : unit === 's' ? .25 : 1);
    }
    // Changes the pitch axis; 'fit' also rescales the events.
    function range(fit) {
      const r = [$('pitchLow').valueAsNumber, $('pitchHigh').valueAsNumber];
      if (!validAxis(r)) { note('Choose increasing pitch limits between −48 and +48 st.'); return; }
      if (!fit) { axis = r; note(''); sync(); return; }
      const list = score.map(e => ({...e, pitch: round(r[0] + (e.pitch - axis[0]) / (axis[1] - axis[0]) * (r[1] - r[0]))}));
      if (list.some(e => rowError(e))) { note('This rescale would move an event beyond ±48 st.'); return; }
      axis = r; commit(list, selected?.id);
    }
    const yOf = (p, h) => 6 + (axis[1] - p) / (axis[1] - axis[0]) * (h - 12);
    // Draws the ruler, the grid and the events.
    function drawTimeline() {
      const ruler = surface('ruler'), s = surface('events'), labels = surface('pitchLabels');
      if (!s || !ruler || !labels) return;
      const {ctx: g, w, h} = s, lc = labels.ctx, grid = Number($('grid').value) / factor(); if (!positive(grid)) return;
      const step = grid * Math.max(1, Math.ceil(span / grid / (w / 10))), every = Math.max(1, Math.ceil(55 / (w * step / span)));
      ruler.ctx.font = lc.font = '10px ui-monospace,monospace'; lc.textAlign = 'right'; lc.fillStyle = ruler.ctx.fillStyle = '#40534b';
      for (let i = 0; i <= Math.floor(span / step) && i <= w; i++) {
        const x = i * step / span * w; line(g, x, 0, x, h, '#cdd5c9');
        if (i % every === 0 && x < w - 45) ruler.ctx.fillText(String(round(i * step * factor())), x + 2, ruler.h - 4);
      }
      ruler.ctx.textAlign = 'right'; ruler.ctx.fillText(String(round(span * factor())), w - 2, ruler.h - 4); ruler.ctx.textAlign = 'left';
      const target = (axis[1] - axis[0]) / Math.max(1, h / 31), tick = [.001, .01, .05, .1, .25, .5, 1, 2, 3, 6, 12, 24, 48].find(v => v >= target) ?? 48;
      for (let k = Math.ceil(axis[0] / tick); k <= Math.floor(axis[1] / tick); k++) {
        const p = round(k * tick), y = yOf(p, h); line(g, 0, y, w, y, p === 0 ? '#84968a' : '#d4dacf', p === 0 ? 1.5 : 1);
        lc.fillText((p > 0 ? '+' : '') + p, labels.w - 5, clamp(y + 3, 9, h - 1));
      }
      // One event; the bar shows its transposed length.
      function bar(e, active) {
        if (e.t > span || e.pitch < axis[0] || e.pitch > axis[1]) return;
        const x = clamp(e.t / span * w, 1, w - 1), y = yOf(e.pitch, h), ink = active ? '#ad4b2e' : '#416957';
        if (src()) { g.fillStyle = ink; g.globalAlpha = active ? .8 : .46; g.fillRect(x, y - 3, Math.min(w - x, durationOf(e) / span * w), 6); g.globalAlpha = 1; }
        line(g, x, y - 6, x, y + 6, ink, active ? 3 : 2); g.fillStyle = ink; g.fillRect(x - 2, y - 2, 4, 4);
      }
      for (const e of score) if (e !== selected) bar(e, false);
      if (selected) bar(selected, true);
      if (fresh && CDP.page.result) { const x = $('outAudio').currentTime / span * w; if (x <= w) line(g, x, 0, x, h, '#24393b'); }
    }
    function plotPosition(e) { const b = $('events').getBoundingClientRect(); return {x: e.clientX - b.left, y: e.clientY - b.top, w: b.width, h: b.height}; }
    // Time and pitch under the pointer, with the snap settings applied.
    function plotValues(pos) {
      const {x, y, w, h} = pos, step = Number($('grid').value) / factor(), time = clamp(x / w, 0, 1) * span;
      const p = axis[1] - clamp((y - 6) / (h - 12), 0, 1) * (axis[1] - axis[0]);
      return [round(clamp($('snap').checked ? Math.round(time / step) * step : time, 0, span)), clamp($('pitchSnap').checked ? Math.round(p) : Math.round(p * 100) / 100, ...axis)];
    }
    function audition(t) { const out = $('outAudio'); out.currentTime = t; out.play().catch(err => note(err.message)); }
    function mount(holder) {
      holder.append(el('div', {html:
        '<div class="head"><h2>Output timeline</h2><span id="extentInfo" class="subtle"></span></div>' +
        '<div class="controls timing"><label>Span <input id="span" type="number" min="0" step="any" value="4"></label><select id="unit" aria-label="Timeline units"><option value="s">Seconds</option><option value="b">Quarter-note beats</option></select><label>♩ BPM <input id="bpm" type="number" value="60" min="0" step="any"></label><label>Grid <select id="grid"></select></label><label><input id="snap" type="checkbox"> Snap time</label></div>' +
        '<div class="plot"><canvas class="canvas ruler" id="ruler" aria-label="Output time ruler"></canvas><canvas class="canvas paper-plot" id="pitchLabels" aria-label="Transposition in semitones"></canvas><canvas class="canvas paper-plot" id="events" tabindex="0" aria-label="Time and pitch editor. Click to add an event. Drag its onset to move it in time and pitch."></canvas></div>' +
        '<div class="controls"><span>Pitch view (st)</span><label>Min <input id="pitchLow" type="number" min="-48" max="48" step="any" value="-12"></label><label>Max <input id="pitchHigh" type="number" min="-48" max="48" step="any" value="12"></label><button id="setRange">Set</button><button id="scaleRange">Rescale pitches</button><label><input type="checkbox" id="pitchSnap"> Snap to semitone</label></div>' +
        '<p class="subtle">Click to place an event. Drag its attack to change time and pitch. Bar length shows the transposed source duration.</p>' +
        '<div class="controls"><label>Event <select id="eventSelect"></select></label><label>Time <input id="eventTime" type="number" min="0" step="any" value="0"></label><label>Pitch (st, −48…48) <input id="pitch" type="number" min="-48" max="48" step="any" value="0"></label><label>Gain (≥ 0) <input id="gain" type="number" min="0" step="any" value="1"></label><button id="add">Add event</button><button id="apply">Update selected</button><button id="remove">Remove</button><button id="clear">Clear all</button><button id="audition">Audition from event</button></div>' +
        '<details class="scorePanel" id="scorePanel"><summary>Event table</summary><div class="scoreWrap"><table class="score"><thead><tr><th>Event</th><th>Output time (s)</th><th>Pitch (st)</th><th>Gain</th></tr></thead><tbody id="rows"></tbody></table></div>' +
        '<details><summary>Paste or load score</summary><textarea id="scoreText" rows="4" aria-label="Score triples in seconds, semitones and gain"></textarea><div class="controls"><button id="pasteScore">Apply text</button><label class="button">Load TXT<input id="loadScore" type="file" accept=".txt,text/plain"></label><button id="saveScore">Save TXT</button></div></details></details>' +
        '<div class="controls"><label>Overall attenuation (attenuation, 0–1) <input id="atten" type="number" value="1" min="0" max="1" step="any"></label></div>' +
        '<div class="msg" id="feedback" role="status"></div>'}));
      document.body.append(el('dialog', {id: 'spanDialog', html: '<h2>Change timeline span</h2><div class="controls"><button id="keepSpan">Keep event times</button><button id="fitSpan">Rescale events</button><button id="spanCancel">Cancel</button></div>'}));
      $('spanCancel').onclick = () => $('spanDialog').close();
      gridOptions();
      $('add').onclick = () => write($('eventTime').valueAsNumber / factor(), $('pitch').valueAsNumber, $('gain').valueAsNumber);
      $('apply').onclick = () => { if (selected) write($('eventTime').valueAsNumber / factor(), $('pitch').valueAsNumber, $('gain').valueAsNumber, selected.id); };
      $('remove').onclick = removeSelected; $('clear').onclick = () => commit([], null);
      $('eventSelect').onchange = () => select($('eventSelect').value);
      $('scorePanel').ontoggle = refreshRows;
      $('pasteScore').onclick = () => run(() => importScore($('scoreText').value)); fileInput('loadScore', importScore);
      // MIDI file → events. Chords stay chords: every note is one event.
      $('audition').after(CDP.midi.button('loadMidi', file => CDP.midi.open(file, CDP.midi.events({
        pitch: {label: 'MIDI note played at 0 semitones', value: 60, title: '60 is middle C (C4). Enter the pitch of the sound to make the result follow the written notes.'},
        limits: [-48, 48], number: (n, c) => n.p - c.pitch,
        help: 'Each note becomes one event. SEQUENCE plays the whole source for every event, so note lengths are not used.',
        apply: c => {
          const list = c.notes.map(n => ({id: nextId(), t: round(n.t), pitch: clamp(n.p - c.pitch, -48, 48), gain: c.velocity ? round(n.vel / 127) : 1}));
          if (c.bpm) bpm = c.bpm; span = Math.max(c.existing === 'add' ? span : 0, Number(c.length.toFixed(3)));
          for (const e of list) axis = [Math.min(axis[0], e.pitch), Math.max(axis[1], e.pitch)];
          commit(c.existing === 'add' ? [...score, ...list] : list, list[0].id); note(list.length + ' events imported from ' + file.name + '.');
        }})), note));
      $('saveScore').onclick = () => download('sequence-score.txt', scoreText(), 'text/plain');
      $('unit').onchange = () => { unit = $('unit').value; gridOptions(); sync(); };
      $('bpm').onchange = () => { const n = $('bpm').valueAsNumber; if (positive(n)) bpm = n; sync(); };
      $('grid').onchange = () => drawTimeline();
      // Changes the timeline span; asks first when events exist.
      $('span').onchange = () => {
        const s = $('span').valueAsNumber / factor(); if (!positive(s)) { note('Enter a positive timeline span.'); sync(); return; }
        if (score.length && s !== span) { pendingSpan = s; $('spanDialog').showModal(); } else span = s; sync();
      };
      $('keepSpan').onclick = () => { span = pendingSpan; $('spanDialog').close(); sync(); };
      // Rescales the events to the new span.
      $('fitSpan').onclick = () => {
        const list = score.map(e => ({...e, t: e.t / span * pendingSpan})); $('spanDialog').close();
        if (list.some(e => rowError(e))) { note('Rescaled time is out of range.'); return; }
        span = pendingSpan; commit(list, selected?.id);
      };
      $('setRange').onclick = () => range(false); $('scaleRange').onclick = () => range(true);
      // Changes the overall attenuation.
      $('atten').onchange = () => {
        const v = $('atten').valueAsNumber; if (!inRange(v, 0, 1)) { note('Overall attenuation must be between 0 and 1.'); $('atten').value = atten; return; }
        atten = v; note(''); changed(); sync();
      };
      const ev = $('events');
      // Pointer down: selects an event (repeated clicks go through overlapping ones) or adds one.
      ev.onpointerdown = e => {
        if (e.button !== 0) return;
        const pos = plotPosition(e), hits = score.filter(n => n.t <= span && inRange(n.pitch, ...axis) && Math.abs(pos.x - n.t / span * pos.w) <= 7 && Math.abs(pos.y - yOf(n.pitch, pos.h)) <= 7);
        if (hits.length) { const index = hits.findIndex(n => n.id === selected?.id); select(hits[(index + 1) % hits.length].id); }
        else { const [t, p] = plotValues(pos); write(t, p, 1); }
        drag = {pointer: e.pointerId, id: selected.id, start: pos, t: selected.t, p: selected.pitch, gain: selected.gain};
        ev.setPointerCapture(e.pointerId);
      };
      // Dragging moves the event in time and pitch.
      ev.onpointermove = e => {
        if (!drag || drag.pointer !== e.pointerId) return;
        const pos = plotPosition(e), dx = pos.x - drag.start.x, dy = pos.y - drag.start.y; if (!dx && !dy) return;
        const [t, p] = plotValues({...pos, x: drag.t / span * pos.w + dx, y: yOf(drag.p, pos.h) + dy});
        write(dx ? t : drag.t, dy ? p : drag.p, drag.gain, drag.id);
      };
      ev.onlostpointercapture = () => { drag = null; };
      ev.onkeydown = e => { if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); removeSelected(); } };
      $('audition').onclick = () => { if (!selected) return; if (fresh) { audition(selected.t); return; } queuedAudition = selected.t; $('render').click(); };
      $('render').addEventListener('click', e => { if (e.isTrusted) queuedAudition = null; }, true);
      $('outAudio').addEventListener('timeupdate', drawTimeline); $('outAudio').addEventListener('seeked', drawTimeline);
      new ResizeObserver(() => drawTimeline()).observe(ev);
    }
    function rendered() { fresh = true; update(); drawTimeline(); if (queuedAudition !== null) { const t = queuedAudition; queuedAudition = null; audition(t); }
      const r = CDP.page.result; return 'Rendered · ' + seconds(r.d) + ' · ' + r.channels + ' ch · ' + r.rate + ' Hz'; }
    function update() { $('audition').disabled = $('render').disabled || !selected; }
    const problem = () => capacityError(score) || (score.length ? '' : 'Place an event to render.');
    // A click on the source seeks the source player.
    function pointerDown(e) { if (!src()) return true; const r = $('source').getBoundingClientRect(); $('sourceAudio').currentTime = clamp((e.clientX - r.left) / r.width, 0, 1) * src().d; return true; }
    function argument(tables, part) { if (part === 'score') { tables['/score.txt'] = scoreText(); return '/score.txt'; } return decimal(atten); }
    function save() { return {attenuation: atten, events: score.map(e => ({id: e.id, timeSeconds: e.t, semitones: e.pitch, gain: e.gain})), editor: {span, unit, bpm, grid: Number($('grid').value), snap: $('snap').checked, pitchSnap: $('pitchSnap').checked, axis: [...axis]}}; }
    function restore(p) {
      const ed = p.editor;
      if (!Array.isArray(p.events) || !inRange(p.attenuation, 0, 1) || !validAxis(ed?.axis) || !positive(ed.bpm) || !positive(ed.span) || !['s', 'b'].includes(ed.unit)) throw Error('Choose a complete Sequence preset.');
      const list = p.events.map(e => ({id: e?.id, t: e?.timeSeconds, pitch: e?.semitones, gain: e?.gain})), ids = new Set();
      for (const e of list) { if (typeof e.id !== 'string' || !e.id || ids.has(e.id) || rowError(e)) throw Error('Invalid event in Sequence preset.'); ids.add(e.id); }
      ({span, unit, bpm} = ed); axis = [...ed.axis]; atten = p.attenuation;
      $('snap').checked = !!ed.snap; $('pitchSnap').checked = !!ed.pitchSnap; gridOptions(ed.grid); commit(list, list[0]?.id);
    }
    return {mount, render: sync, update, rendered, problem, pointerDown, argument, save, restore};
  };
  // Presets saved by the single-file editor: parameters {attenuation, events}, editor, reference {source, seconds}.
  window.SEQUENCE_IMPORT = function (p, ctx) {
    if (!Array.isArray(p?.parameters?.events)) return p;
    if (p.version !== 1 || p.process !== 'cdp.extend.sequence') throw Error('Choose a complete Sequence preset.');
    const seconds = Number.isFinite(p.reference?.seconds) && p.reference.seconds > 0 ? p.reference.seconds : ctx.d;
    return {version: 1, process: 'cdp.extend.sequence', name: typeof p.name === 'string' ? p.name : 'SEQUENCE', mode: 1, reference: {seconds, rate: ctx.rate},
      parameters: {}, attenuation: p.parameters.attenuation, events: p.parameters.events, editor: p.editor, automation: null};
  };
})();
CDP.process({
  key: 'sequence', program: 'extend', argv0: 'sequence', title: 'SEQUENCE', processId: 'cdp.extend.sequence',
  paths: {cdp: 'Time domain › EXTEND › SEQUENCE', soundshaper: 'Edit/Mix › EDIT › SINGLE-SOURCE SEQUENCER', command: 'extend sequence'},
  manual: 'sequence', engine: ['extend'], output: '-f',
  intro: 'Place events on the time and pitch plane. Each event plays the whole source, transposed by changing its speed, so a higher pitch is also shorter.',
  params: [],
  modules: [{use: 'sequenceEditor'}],
  argv: ['@module:sequenceEditor:score', '@module:sequenceEditor:atten'],
  importPreset: (p, ctx) => SEQUENCE_IMPORT(p, ctx),
  css: '.plot{display:grid;grid-template-columns:3.6em minmax(0,1fr);align-items:stretch}.plot .ruler{grid-column:2}.plot #events,.plot #pitchLabels{height:clamp(176px,23vh,258px);background:#e9ece2}#events{touch-action:none;cursor:crosshair}#events:focus-visible{outline:2px solid var(--green)}#eventSelect{max-width:13em}.msg:empty{display:none}.scoreWrap{max-height:17rem;overflow:auto}.score{border-collapse:collapse;font-size:13px}.score th,.score td{padding:2px 6px;text-align:left}.score th{position:sticky;top:0;background:var(--d-soft,#e9ece2)}.score tr[aria-selected=true]{background:var(--d-sel,#e6ecde)}.score input{width:8em;max-width:18vw}.score button{min-width:3em}#scoreText{width:min(100%,42em);box-sizing:border-box}.scorePanel{margin:6px 0}'
});
