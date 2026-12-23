// EXTEND ZIGZAG · definition for cdp-lib
// CDP: extend zigzag 1 infile outfile start end dur minzig [-ssplicelen] [-mmaxzig] [-rseed]
//      extend zigzag 2 infile outfile timefile [-ssplicelen]
// Mode 2 reads an ordered list of source times. Visits may repeat or go back; output time follows the route.
(function () {
  const {$, el, clamp, line, surface} = CDP.util;
  const round = v => Number(v.toFixed(7));
  const seconds = v => Number.isFinite(v) ? v.toFixed(3) + ' s' : '—';
  // MODULE: Zigzag route. The turning times in the source, as a path that can be dragged and as text.
  CDP.modules.zigzagRoute = function (ctx) {
    let route = [], selected = -1, unit = 's', bpm = 60, diagram = [], drag = null, graphDrag = null;
    const S = ctx.state, on2 = () => ctx.mode === 2, splice = () => S.splice ?? 15;
    const factor = () => unit === 'b' ? bpm / 60 : 1;
    const travel = () => { let t = 0; return route.map((v, i) => { if (i) t += Math.abs(v - route[i - 1]); return t; }); };
    const total = () => on2() ? (travel().at(-1) || 0) : S.duration;
    function changed() { ctx.markChanged(); ctx.sync(); }
    // Fills the grid menu for seconds or beats.
    function gridOptions(value) {
      const values = unit === 's' ? [.01, .05, .1, .25, .5, 1, 5] : [.125, .25, .5, 1, 2, 4];
      $('zzGrid').replaceChildren(...values.map(n => new Option(n + (unit === 's' ? ' s' : ' beat'), String(n))));
      $('zzGrid').value = String(values.includes(value) ? value : unit === 's' ? .25 : 1);
    }
    function mount(holder) {
      const section = el('section', {class: 'section', id: 'zzTimeline', html:
        '<div class="head"><h2>Output timeline</h2></div>' +
        '<div class="controls timing"><label><span id="zzDurLabel">Travel before splices</span> <input id="zzDuration" type="number" step="any" readonly></label><select id="zzUnit" aria-label="Timeline units"><option value="s">Seconds</option><option value="b">Quarter-note beats</option></select><label>♩ BPM <input id="zzBpm" value="60" type="number" step="any" min="1"></label><label>Grid <select id="zzGrid"></select></label></div>' +
        '<canvas class="ruler canvas" id="zzRuler" aria-label="Time ruler"></canvas>' +
        '<div id="ordered"><div class="lanehead"><strong>Marker sequence <small>timefile</small></strong><small>Source position (s)</small></div>' +
        '<div class="subtle">Click on the waveform to place a time marker. Markers play in the order you add them.</div>' +
        '<canvas class="lane canvas graph paper-plot" id="path" aria-label="Source position over travel time. Drag a visit vertically to move it."></canvas>' +
        '<div class="controls"><label>Marker <select id="visits" aria-label="Selected marker"></select></label><label>Source (s) <input type="number" id="position" min="0" step="any"></label><button id="insert">Insert at cursor</button><button id="earlier">Earlier</button><button id="later">Later</button><button id="remove">Remove</button></div>' +
        '<details class="subtle"><summary>Route text · import / export</summary><textarea id="textRoute" rows="3" aria-label="Source times, separated by spaces or newlines"></textarea><div class="controls"><button id="applyText">Apply text</button><label class="button">Load TXT<input id="textFile" type="file" accept=".txt,text/plain"></label><button id="export">Save TXT</button></div></details></div>' +
        '<div class="subtle" id="zzWarn"></div>'});
      holder.closest('section').after(section);
      gridOptions();
      $('zzUnit').onchange = () => { unit = $('zzUnit').value; gridOptions(); update(); };
      $('zzBpm').onchange = () => { const v = $('zzBpm').valueAsNumber; if (Number.isFinite(v) && v > 0) bpm = v; $('zzBpm').value = bpm; update(); };
      $('zzGrid').onchange = () => draw();
      $('visits').onchange = () => { selected = Number($('visits').value); render(); };
      const move = d => { const to = selected + d; [route[selected], route[to]] = [route[to], route[selected]]; selected = to; changed(); };
      $('insert').onclick = () => { selected++; route.splice(selected, 0, round(Number($('sourceSeek').value))); changed(); };
      $('earlier').onclick = () => move(-1); $('later').onclick = () => move(1);
      $('remove').onclick = () => { route.splice(selected, 1); selected = Math.min(selected, route.length - 1); changed(); };
      $('position').onchange = () => { const v = $('position').valueAsNumber; if (Number.isFinite(v)) { route[selected] = v; changed(); } else render(); };
      $('applyText').onclick = () => applyText($('textRoute').value);
      $('textFile').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (f) { try { applyText(await f.text()); } catch (err) { $('status').textContent = err.message; } } };
      $('export').onclick = () => { const a = el('a', {href: URL.createObjectURL(new Blob([route.join('\n') + '\n'], {type: 'text/plain'})), download: 'zigzag-route.txt'}); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
      // Selects the nearest corner of the path.
      $('path').onpointerdown = e => {
        if (!ctx.source || e.button !== 0 || !$('sourceChoice').hidden) return;
        const box = $('path').getBoundingClientRect(), x = e.clientX - box.left, y = e.clientY - box.top;
        let hit = -1, best = 13; diagram.forEach((pt, i) => { const d = Math.hypot(pt.x - x, pt.y - y); if (d < best) { best = d; hit = i; } });
        if (hit < 0) return; selected = hit; graphDrag = {extent: route.reduce((m, t) => Math.max(m, t), ctx.source.d)};
        $('path').setPointerCapture(e.pointerId); render();
      };
      // Dragging moves the corner in source time.
      $('path').onpointermove = e => {
        if (!graphDrag) return; const box = $('path').getBoundingClientRect();
        route[selected] = round(clamp((box.height - 10 - (e.clientY - box.top)) / (box.height - 20) * graphDrag.extent, 0, ctx.source.d)); changed();
      };
      $('path').onlostpointercapture = () => { graphDrag = null; };
      new ResizeObserver(() => draw()).observe($('path'));
    }
    // Reads the route from the text field.
    function applyText(text) {
      const words = text.trim() ? text.trim().split(/\s+/) : [], next = words.map(Number);
      if (next.some((v, i) => !Number.isFinite(v) || !/^[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?$/i.test(words[i]))) { $('status').textContent = 'Route text contains a non-numeric entry.'; return; }
      route = next; selected = route.length ? 0 : -1; changed();
    }
    // Called on every settings change (ctx.sync): the route controls, the duration readout and the warnings.
    function render() {
      $('ordered').hidden = !on2();
      $('zzDurLabel').textContent = on2() ? 'Travel before splices' : 'Target duration';
      const d = total(); $('zzDuration').value = ctx.source && Number.isFinite(d) ? round(d * factor()) : '';
      $('source').title = on2() ? 'Click on the waveform to place a time marker.' : 'Drag A or B to set the turn interval.';
      $('source').setAttribute('aria-label', $('source').title);
      $('visits').replaceChildren(...route.map((v, i) => new Option(String(i + 1), String(i))));
      $('visits').value = String(selected); $('position').value = route[selected] ?? ''; if (ctx.source) $('position').max = ctx.source.d;
      $('position').disabled = $('remove').disabled = selected < 0; $('earlier').disabled = selected <= 0; $('later').disabled = selected < 0 || selected === route.length - 1;
      $('insert').disabled = !ctx.source; $('textRoute').value = route.join('\n');
      update();
    }
    function update() {
      const warnings = [];
      if (on2() && ctx.source) {
        let tight = false, forward = false;
        for (let i = 1; i < route.length; i++) {
          const step = route[i] - route[i - 1];
          if (Math.abs(step) <= 2 * splice() / 1000 + .001) tight = true;
          if (i > 1 && step * (route[i - 1] - route[i - 2]) > 0) forward = true;
        }
        if (tight) warnings.push('Short or coincident visits may be skipped or rejected at this splice length.');
        if (forward) warnings.push('CDP may join successive legs travelling in the same direction.');
      }
      $('zzWarn').textContent = warnings.join(' ');
      $('locread').textContent = !ctx.source ? '' : on2() ? (selected >= 0 ? 'Marker ' + (selected + 1) + ' · ' + seconds(route[selected]) : '') : 'A ' + seconds(S.start) + ' · B ' + seconds(S.end);
      const d = total(); $('zzDuration').value = ctx.source && Number.isFinite(d) ? round(d * factor()) : '';
      draw();
    }
    function draw() {
      const T = total(), ruler = surface('zzRuler'), s = on2() ? surface('path') : null, gridStep = Number($('zzGrid').value) / factor();
      for (const box of [ruler, s]) {
        if (!box) continue;
        const {ctx: g, w, h} = box;
        if (box === s) { g.fillStyle = '#e9ece2'; g.fillRect(0, 0, w, h); }
        g.fillStyle = '#50625b'; g.font = '10px ui-monospace,monospace';
        if (!Number.isFinite(T) || T <= 0 || !gridStep) continue;
        const step = gridStep * Math.max(1, Math.ceil(T / (gridStep * Math.max(1, w / 7)))), every = Math.max(1, Math.ceil(62 / (w * step / T)));
        for (let i = 0; i <= Math.floor(T / step); i++) {
          const x = i * step / T * w; line(g, x, box === ruler ? h - 7 : 0, x, h, '#d1d6cb');
          if (box === ruler && i % every === 0 && x < w - 55) g.fillText(String(round(i * step * factor())), x + 2, h - 10);
        }
        if (box === ruler) { g.textAlign = 'right'; g.fillText(String(round(T * factor())), w - 1, h - 10); g.textAlign = 'left'; }
      }
      diagram = []; if (!s || !ctx.source) return;
      const {ctx: g, w, h} = s, ts = travel(), extent = route.reduce((m, t) => Math.max(m, t), ctx.source.d);
      for (let i = 0; i <= 2; i++) { const y = 10 + (h - 20) * i / 2; line(g, 0, y, w, y, '#d1d6cb'); g.fillStyle = '#50625b'; g.fillText(round(extent * (1 - i / 2)) + ' s', 5, y - 2); }
      diagram = ts.map((t, i) => ({x: clamp(t / (T || 1) * w, 4, w - 4), y: h - 10 - route[i] / extent * (h - 20)}));
      diagram.forEach((v, i) => { if (i) line(g, diagram[i - 1].x, diagram[i - 1].y, v.x, v.y, '#416957', 1.8); });
      diagram.forEach((v, i) => { g.fillStyle = i === selected ? '#ad4b2e' : '#416957'; g.beginPath(); g.arc(v.x, v.y, i === selected ? 5 : 3, 0, Math.PI * 2); g.fill(); });
    }
    // Draws the route times, or start and end, on the source waveform.
    function drawSource(box) {
      const {ctx: g, w, h} = box, d = ctx.source.d, toX = t => clamp(t / d * w, 1, w - 1), ink = '#ffb178';
      // One labelled line.
      const mark = (t, label, active) => {
        if (!Number.isFinite(t) || t < 0 || t > d) return;
        const x = toX(t); line(g, x, 0, x, h, ink, active ? 2.5 : 1); g.font = 'bold 12px sans-serif';
        const tw = g.measureText(label).width + 6, left = clamp(x - 1, 0, w - tw);
        g.fillStyle = active ? ink : '#172e31'; g.fillRect(left, 0, tw, 17); g.fillStyle = active ? '#172e31' : ink; g.fillText(label, left + 3, 13);
      };
      if (!on2()) {
        if (Number.isFinite(S.start) && Number.isFinite(S.end)) { g.fillStyle = '#aebf97'; g.globalAlpha = .14; g.fillRect(toX(S.start), 0, toX(S.end) - toX(S.start), h); g.globalAlpha = 1; }
        mark(S.start, 'A', true); mark(S.end, 'B', true);
      } else { route.forEach((t, i) => { if (i !== selected) mark(t, String(i + 1), false); }); if (selected >= 0) mark(route[selected], String(selected + 1), true); }
    }
    const sourceTime = e => { const r = $('source').getBoundingClientRect(); return round(clamp((e.clientX - r.left) / r.width, 0, 1) * ctx.source.d); };
    function editAt(t) { if (on2()) route[selected] = t; else { S[drag] = t; ctx.touch(drag); } changed(); }
    // Pointer on the source: moves start or end (mode 1), or selects, adds and moves a route time (mode 2).
    function pointerDown(e) {
      if (e.button !== 0 || !ctx.source || !$('sourceChoice').hidden) return true;
      const t = sourceTime(e), radius = ctx.source.d * 8 / $('source').clientWidth;
      if (!on2()) drag = Math.abs(t - S.start) < Math.abs(t - S.end) ? 'start' : 'end';
      else {
        let hit = selected >= 0 && Math.abs(t - route[selected]) <= radius ? selected : -1;
        if (hit < 0) hit = route.findIndex(v => Math.abs(t - v) <= radius);
        drag = 'visit';
        if (hit >= 0) { selected = hit; render(); $('source').setPointerCapture(e.pointerId); return true; }
        selected = route.length; route.push(t);
      }
      $('source').setPointerCapture(e.pointerId); editAt(t); return true;
    }
    const pointerMove = e => { if (!drag) return false; editAt(sourceTime(e)); return true; };
    const pointerLost = () => { drag = null; return true; };
    function bindSource(fit, ratio) { if (fit) route = route.map(t => round(t * ratio)); }
    function problem() {
      if (!on2()) return '';
      const d = ctx.source.d;
      if (route.some(v => !Number.isFinite(v) || v < 0 || v > d)) return 'Each visit must lie between 0 and ' + seconds(d) + '.';
      return route.length < 2 ? 'Place at least two markers to render.' : '';
    }
    function argument(tables) { tables['/route.txt'] = route.join('\n') + '\n'; return '/route.txt'; }
    function save() { return {route: route.slice(), editor: {unit, bpm, grid: Number($('zzGrid').value)}}; }
    function restore(p) {
      if (!Array.isArray(p.route) || !p.route.every(Number.isFinite)) throw Error('Unsupported or incomplete ZigZag preset.');
      route = p.route.slice(); selected = route.length ? 0 : -1;
      unit = p.editor?.unit === 'b' ? 'b' : 's'; bpm = Number.isFinite(p.editor?.bpm) && p.editor.bpm > 0 ? p.editor.bpm : 60;
      $('zzUnit').value = unit; $('zzBpm').value = bpm; gridOptions(p.editor?.grid);
    }
    return {mount, render, update, drawSource, pointerDown, pointerMove, pointerLost, bindSource, problem, argument, save, restore};
  };
  // Presets saved by the single-file ZIGZAG editor: parameters {mode '1'|'2', route, random{…}, spliceMode, splice}.
  window.ZIGZAG_IMPORT = function (p, ctx) {
    const s = p?.parameters;
    if (!s || !s.random) return p;
    const keys = ['start', 'end', 'duration', 'min', 'max', 'seed'];
    if (p.version !== 1 || !['1', '2'].includes(s.mode) || !Array.isArray(s.route) || !s.route.every(Number.isFinite) || !keys.every(k => Number.isFinite(s.random[k])) ||
      !['default', 'explicit'].includes(s.spliceMode) || !Number.isFinite(s.splice) || !Number.isFinite(p.reference?.seconds) || p.reference.seconds <= 0) throw Error('Unsupported or incomplete ZigZag preset.');
    return {version: 1, process: 'cdp.extend.zigzag', name: typeof p.name === 'string' ? p.name : 'ZIGZAG', mode: Number(s.mode),
      reference: {seconds: p.reference.seconds, rate: p.reference.rate ?? ctx.rate},
      parameters: {...Object.fromEntries(keys.map(k => [k, s.random[k]])), splice: s.spliceMode === 'default' ? null : s.splice},
      route: s.route, editor: p.editor, automation: null};
  };
})();
CDP.process({
  key: 'zigzag', program: 'extend', argv0: 'zigzag', title: 'ZIGZAG', processId: 'cdp.extend.zigzag',
  paths: {cdp: 'Time domain › EXTEND › ZIGZAG', soundshaper: 'Soundfile › EXTEND/SEGMENT › ZIG-ZAG', command: 'extend zigzag'},
  manual: 'zigzag', engine: ['extend'], output: '-f', firstMode: 2, sourceBound: true,
  intro: m => m === 2 ? 'Click on the waveform to place the visits in the order CDP plays them. A visit may repeat or go back.' : 'Drag A and B on the waveform to set the turn interval. CDP chooses the turning points inside it.',
  modes: [{label: 'Random zigzags'}, {label: 'Ordered route'}],
  params: [
    {id: 'start', native: 'start', type: 'number', desc: 'Start', unit: 's', range: [0, d => d - .015], rangeText: '0 s to source − 0.015 s', init: () => 0, modes: [1]},
    {id: 'end', native: 'end', type: 'number', desc: 'End', unit: 's', range: [.031, d => d], rangeText: '0.031 s to source duration', init: d => d, modes: [1]},
    {id: 'duration', native: 'dur', type: 'number', desc: 'Target duration', unit: 's', range: [0, 32767], rangeText: 'above source duration, up to 32767 s', init: d => round7(2 * d), modes: [1], common: 'duration'},
    {id: 'min', native: 'minzig', type: 'number', desc: 'Min leg', unit: 's', range: [.031, d => d - .03], rangeText: '0.031 s to source − 0.03 s', init: d => round7(Math.max(.031, Math.min(.1, d / 10))), modes: [1]},
    {id: 'splice', native: 'splicelen', flag: '-s', type: 'number', desc: 'Splice', unit: 'ms', range: [1, 5000], init: null, blank: 15, note: 'CDP default 15 until edited', common: 'splice'},
    {id: 'max', native: 'maxzig', flag: '-m', type: 'number', desc: 'Max leg', unit: 's', range: [.031, d => d - .03], rangeText: '0.031 s to source − 0.03 s', init: d => round7(Math.min(d - .030, Math.max(.5, d / 3))), modes: [1]},
    {id: 'seed', native: 'seed', flag: '-r', type: 'integer', desc: 'Random seed', range: [0, 32767], note: '0 = fresh sequence', init: 17, modes: [1], common: 'seed'}
  ],
  modules: [{use: 'zigzagRoute'}],
  argv: m => m === 1 ? ['start', 'end', 'duration', 'min', 'splice', 'max', 'seed'] : ['@module:zigzagRoute', 'splice'],
  check: (s, c) => {
    if (c.mode === 2) return '';
    const d = c.source.d, sp = s.splice ?? 15;
    if (s.end - s.start <= s.min) return 'Place the turn interval inside the source and make it wider than the minimum leg.';
    if (s.duration <= d) return 'Target duration must exceed ' + d.toFixed(3) + ' s.';
    if (s.min + 1e-10 < 2 * sp / 1000 + .001 || s.max <= s.min) return 'Leg limits must fit the source and splice. The minimum is ' + Math.max(.031, 2 * sp / 1000 + .001).toFixed(3) + ' s and the maximum is ' + (d - .030).toFixed(3) + ' s.';
    return '';
  },
  importPreset: (p, ctx) => ZIGZAG_IMPORT(p, ctx),
  css: '#path{background:#e9ece2}#visits{font:13px ui-monospace,monospace;max-width:15em}#textRoute{display:block;width:min(100%,42em);font:13px ui-monospace,monospace;background:var(--field);color:var(--ink)}.msg:empty{display:none}'
});
function round7(v) { return Number(v.toFixed(7)); }
