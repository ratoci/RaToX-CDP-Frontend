// REPEATER · definition for cdp-lib
// CDP: repeater repeater 1 infile outfile datafile [-rrand] [-ppshift]
//      repeater repeater 2 infile outfile datafile [-rrand] [-ppshift]
//      repeater repeater 3 infile outfile datafile accel warp fade [-rrand] [-ppshift]
//      datafile: one row per region, start end count spacing, played in score order.
// Ported from the single-file Repeater editor: regions are dragged on the source waveform.
(function () {
  const {$, el, clamp, surface} = CDP.util;
  const round = v => Number(v.toFixed(9)), seconds = v => round(v) + ' s';
  const fields = ['start', 'end', 'count', 'spacing'];
  const paramSpecs = {accel: ['Acceleration', 1, 10, 2], warp: ['Warp', .1, 10, .66], fade: ['Fade', .1, 10, .33], rand: ['Delay multiplier', 1, 2, 1], prand: ['Pitch randomisation (st)', 0, 12, 0]};
  // MODULE: Repeater regions. Regions on the source with a repeat count and spacing, written as REPEATER's data file.
  CDP.modules.repeaterRegions = function (ctx) {
    let rows = [], index = -1, auditionFrame = 0, gesture = null;
    const params = {}, src = () => ctx.source, mode = () => ctx.mode, audio = () => $('sourceAudio');
    const note = m => { $('feedback').textContent = m; };
    const limits = k => { const [, lo, hi] = paramSpecs[k]; return [lo, k === 'rand' && mode() === 2 ? 8 : hi]; };
    // Reads a parameter field: one number or 'time value' lines starting at 0.
    function parameter(k, raw = params[k].input.value) {
      const [lo, hi] = limits(k), value = raw.trim(), lines = value.split(/\n/).map(l => l.trim().split(/\s+/).map(Number));
      const valid = v => Number.isFinite(v) && v >= lo && v <= hi;
      if (value && lines.length === 1 && lines[0].length === 1 && valid(lines[0][0])) return {value: String(lines[0][0])};
      if (lines.length && lines.every(([t, v], i) => lines[i].length === 2 && Number.isFinite(t) && t >= 0 && (!i ? t === 0 : t > lines[i - 1][0]) && valid(v))) return {table: lines.map(l => l.join(' ')).join('\n') + '\n'};
      throw Error(paramSpecs[k][0] + ' needs a value from ' + lo + ' to ' + hi + ' or ascending time/value pairs beginning at 0 s.');
    }
    // Checks one region against CDP's limits (minimum length, count and spacing).
    function checkRow(r, d = src()?.d) {
      if (!fields.every(k => Number.isFinite(r[k]))) return 'Enter four numeric values.';
      const min = src() ? 2 * (Math.ceil(.005 * src().rate) + src().channels) / src().rate : .01;
      if (r.start < 0 || r.end - r.start <= min || (d != null && r.end > d)) return 'Place both edges inside the source, more than ' + (min * 1000).toFixed(2) + ' ms apart.';
      if (!Number.isSafeInteger(r.count) || (r.count !== 0 && r.count < 2) || r.count > 2147483647) return 'Repeat count must be 0 or an integer of at least 2.';
      if (r.spacing < 0) return 'Spacing must be zero or positive.';
      return '';
    }
    const activeKeys = () => mode() === 3 ? Object.keys(params) : ['rand', 'prand'];
    function earlyProblem() {
      let msg = !rows.length ? 'Drag on the waveform to add a region.' : '';
      if (!msg) rows.some((r, i) => { msg = checkRow(r) || (i < rows.length - 1 && r.end >= src().d ? 'A region reaching the source end must be last.' : ''); return !!msg; });
      if (!msg) try { activeKeys().forEach(k => parameter(k)); } catch (e) { msg = e.message; }
      return msg;
    }
    function changed() { ctx.markChanged(); ctx.sync(); }
    function render() {
      const r = rows[index];
      $('regions').replaceChildren(...rows.map((r, i) => new Option((i + 1) + ' · ' + seconds(r.start) + ' to ' + seconds(r.end), String(i)))); $('regions').value = String(index);
      for (const k of fields) { $(k).value = r?.[k] ?? ''; $(k).disabled = !r; }
      $('listen').disabled = !r || !src(); $('remove').disabled = !r; $('up').disabled = index < 1; $('down').disabled = !r || index === rows.length - 1;
      $('spacingLabel').textContent = mode() === 2 ? 'Gap after region (s)' : mode() === 3 ? 'Initial onset interval (s)' : 'Onset interval (s)';
      for (const [k, {label, caption}] of Object.entries(params)) { label.hidden = !activeKeys().includes(k); caption.textContent = paramSpecs[k][0] + ' (' + limits(k).join('–') + ') '; }
      $('clearRegions').disabled = $('exportScore').disabled = !rows.length;
      ctx.redrawSource();
    }
    // Creates or changes a region, if it is valid.
    function editRegion(i, start, end) {
      const r = {...(rows[i] ?? {count: 2, spacing: 0}), start: round(start), end: Math.min(src().d, round(end))};
      const msg = checkRow(r); if (msg) { note(msg); return; }
      index = i < 0 ? rows.length : i; rows[index] = r; note(''); changed();
    }
    const stopAudition = () => cancelAnimationFrame(auditionFrame);
    // The data file for CDP.
    function scoreText() {
      return rows.map(({start, end, count, spacing}) => {
        // CDP sizes its overlap buffer before expanding a zero interval.
        // Match the renderer's separately rounded source boundaries, in frames.
        if (src() && mode() !== 2 && Math.round(spacing * src().rate) === 0) spacing = (Math.round(end * src().rate) - Math.round(start * src().rate)) / src().rate;
        return [start, end, count, spacing].join(' ');
      }).join('\n') + '\n';
    }
    const download = (name, content, type) => { const a = el('a', {href: URL.createObjectURL(new Blob([content], {type})), download: name}); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
    function mount(holder) {
      holder.append(el('div', {html:
        '<h3>Source regions</h3><p class="subtle">Drag across the waveform to add a region. Drag either edge of the selected region to trim it. Rows play in score order.</p>' +
        '<div class="controls"><label>Region <select id="regions" size="3"></select></label><label>Start (s) <input type="number" id="start" step="any"></label><label>End (s) <input type="number" id="end" step="any"></label><label>Repeat count <input type="number" id="count" min="0" step="1"></label><label><span id="spacingLabel">Onset interval (s)</span> <input type="number" min="0" id="spacing" step="any"></label></div>' +
        '<div class="controls"><button id="listen">Audition region</button><button id="up">Move up</button><button id="down">Move down</button><button id="remove">Remove</button><button id="clearRegions">Delete all regions</button><button id="exportScore">Save region TXT</button><label class="button">Load region TXT<input type="file" id="importScore" accept=".txt"></label></div>' +
        '<div id="params" class="controls"></div><p class="subtle">Parameters accept a fixed value or a breakpoint table with one source-time / value pair per line.</p><div id="feedback" class="msg" role="status"></div>'}));
      for (const [k, [, , , initial]] of Object.entries(paramSpecs)) {
        const label = el('label'), caption = el('span'), input = el('textarea', {'aria-label': paramSpecs[k][0]});
        label.append(caption, input); $('params').append(label); input.value = String(initial);
        input.oninput = () => { ctx.markChanged(); ctx.update(); }; params[k] = {label, caption, input};
      }
      $('regions').onchange = () => { index = +$('regions').value; render(); };
      // The number fields of the selected region.
      for (const k of fields) $(k).onchange = () => {
        const r = {...rows[index], [k]: $(k).valueAsNumber}, msg = checkRow(r); if (msg) { render(); note(msg); return; }
        rows[index] = r; note(''); changed();
      };
      for (const [id, delta] of [['up', -1], ['down', 1]]) $(id).onclick = () => { const j = index + delta; [rows[index], rows[j]] = [rows[j], rows[index]]; index = j; changed(); };
      $('remove').onclick = () => { rows.splice(index, 1); index = Math.min(index, rows.length - 1); changed(); };
      $('clearRegions').onclick = () => { stopAudition(); audio().pause(); rows = []; index = -1; changed(); };
      // Plays the selected region of the source.
      $('listen').onclick = () => {
        const {start, end} = rows[index], a = audio(); stopAudition(); a.currentTime = start;
        a.play().then(() => { function watch() { if (a.paused) return; if (a.currentTime >= end) a.pause(); else auditionFrame = requestAnimationFrame(watch); } watch(); }).catch(e => note(e.message));
      };
      $('exportScore').onclick = () => download('regions.txt', scoreText(), 'text/plain');
      // Loads a data file; the first line that is not valid stops the import.
      $('importScore').onchange = async e => {
        const f = e.target.files[0]; e.target.value = ''; if (!f) return;
        try {
          const list = (await f.text()).split(/\r?\n/).map(l => l.trim()).filter(l => l && !l.startsWith(';')).map(l => { const v = l.split(/\s+/).map(Number); if (v.length !== 4) throw Error('Each row needs four values.'); return Object.fromEntries(fields.map((k, i) => [k, v[i]])); });
          const msg = list.map(r => checkRow(r)).find(Boolean); if (msg || !list.length) throw Error(msg || 'Empty region score.');
          rows = list; index = 0; note(''); changed();
        } catch (err) { note(err.message); }
      };
    }
    // Source regions: drag to add, drag an edge of the selected region to trim it.
    const geometry = e => { const rect = $('source').getBoundingClientRect(), d = src().d; return {t: clamp((e.clientX - rect.left) / rect.width, 0, 1) * d, radius: 7 * d / rect.width}; };
    // Starts a drag: an edge of the selected region or a new region.
    function pointerDown(e) {
      if (e.button !== 0 || !src()) return true;
      const {t, radius} = geometry(e), r = rows[index]; let edge = null;
      if (r && Math.min(Math.abs(t - r.start), Math.abs(t - r.end)) <= radius) edge = Math.abs(t - r.start) < Math.abs(t - r.end) ? 'start' : 'end';
      gesture = {id: e.pointerId, index, edge, t, start: r?.start, end: r?.end}; $('source').setPointerCapture(e.pointerId); return true;
    }
    function bounds(t) { const g = gesture; if (g.edge === 'start') return [Math.min(t, g.end), g.end]; if (g.edge === 'end') return [g.start, Math.max(t, g.start)]; return [Math.min(t, g.t), Math.max(t, g.t)]; }
    function pointerMove(e) { if (gesture?.id !== e.pointerId) return false; gesture.preview = bounds(geometry(e).t); ctx.redrawSource(); return true; }
    function pointerLost() { gesture = null; ctx.redrawSource(); return true; }
    function mountSource() {
      $('source').addEventListener('pointerup', e => {
        if (gesture?.id !== e.pointerId) return;
        const {index: i, edge, t} = gesture, at = geometry(e).t, range = bounds(at); gesture = null;
        if (at !== t) editRegion(edge ? i : -1, ...range); ctx.redrawSource();
      });
    }
    // Draws the regions over the source waveform.
    function drawSource(s) {
      const d = src().d;
      // One region with its two edges.
      function band(start, end, active) {
        const x = start / d * s.w, w = (end - start) / d * s.w, c = s.ctx;
        c.fillStyle = active ? 'rgba(164,78,41,.24)' : 'rgba(66,106,86,.12)'; c.fillRect(x, 0, w, s.h);
        c.fillStyle = active ? '#a44e29' : '#526b5d'; for (const edge of [x, x + w]) c.fillRect(edge - 1, 0, 2, s.h);
      }
      rows.forEach((r, i) => { if (i !== index) band(r.start, r.end, false); });
      if (rows[index]) band(rows[index].start, rows[index].end, true);
      if (gesture?.preview) band(...gesture.preview, true);
    }
    // The data file, then accel warp fade (mode 3), then -r and -p: fixed values or breakpoint files.
    function argument(tables) {
      const out = ['/regions.txt']; tables['/regions.txt'] = scoreText();
      for (const k of activeKeys()) { const p = parameter(k), path = '/' + k + '.txt'; if (p.table) tables[path] = p.table; out.push(({rand: '-r', prand: '-p'}[k] ?? '') + (p.table ? path : p.value)); }
      return out;
    }
    function save() { return {rows: rows.map(r => ({...r})), texts: Object.fromEntries(Object.entries(params).map(([k, p]) => [k, p.input.value]))}; }
    function restore(p) {
      if (!Array.isArray(p.rows) || p.rows.some(r => !r || checkRow(r, null)) || Object.keys(params).some(k => typeof p.texts?.[k] !== 'string')) throw Error('Choose a valid Repeater preset.');
      rows = p.rows.map(r => ({...r})); index = rows.length ? 0 : -1; for (const k in params) params[k].input.value = p.texts[k];
    }
    return {mount, mountSource, render, earlyProblem, drawSource, pointerDown, pointerMove, pointerLost, argument, save, restore};
  };
  // Presets saved by the single-file editor: {process, version, name, source, mode, rows, parameters: {accel: '2', …}}.
  window.REPEATER_IMPORT = function (p, ctx) {
    if (!Array.isArray(p?.rows) || p.reference) return p;
    if (p.process !== 'cdp.repeater.repeater' || p.version !== 1) throw Error('Choose a valid Repeater preset.');
    return {version: 1, process: p.process, name: typeof p.name === 'string' ? p.name : 'REPEATER', mode: p.mode, reference: {seconds: ctx.d, rate: ctx.rate},
      parameters: {}, rows: p.rows, texts: p.parameters, automation: null};
  };
})();
CDP.process({
  key: 'repeater', program: 'repeater', argv0: 'repeater', title: 'REPEATER', processId: 'cdp.repeater.repeater',
  paths: {cdp: 'Time domain › EXTEND › REPEATER', soundshaper: 'Soundfile › EXTEND/SEGMENT › REPEATER', command: 'repeater repeater'},
  manual: 'repeater', engine: ['repeater'], output: '',
  intro: m => m === 3 ? 'Each region repeats with accelerating onsets. Acceleration, warp and fade shape the run.' : m === 2 ? 'Each region repeats with a gap after every copy.' : 'Each region repeats at a fixed onset interval.',
  modes: [{label: 'Onset interval'}, {label: 'Gap after region'}, {label: 'Accelerating repeats'}],
  params: [],
  modules: [{use: 'repeaterRegions'}],
  argv: ['@module:repeaterRegions'],
  importPreset: (p, ctx) => REPEATER_IMPORT(p, ctx),
  css: '#source{touch-action:none;cursor:crosshair}#params textarea{width:8em;height:2em}#regions{max-width:19em}.msg:empty{display:none}'
});
