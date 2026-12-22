// MODIFY STACK · definition for cdp-lib
// CDP: modify stack infile outfile transpos count lean atk-offset gain dur [-s] [-n]
// "idddd" with STACKDATA (cdp2k/parstruct.c); ranges and defaults (cdp2k/tklib1.c, cdp2k/special.c): transpos −60 to 60
// semitones (default 12), a number or a file of values; count 2–32 (3); lean 0.01–100 (1); atk-offset 0–duration (0);
// gain 0.1–10 (1); dur 0–1 (1). The layer order and levels follow read_stack() in modify/ap_modify.c and
// stack_preprocess() in modify/radical.c, ported exactly in stackModel() below.
(function () {
  const D = window.MODIFY_COMMON, {$, el, fmt, surface, line} = CDP.util;
  const FILE = '/transpos.txt';
  const ratio = st => Math.pow(2, st / 12);
  // The list as CDP reads it: values sorted by CDP's own loop (STACK-001: it does not always sort).
  function cdpSort(list) {
    const p = list.slice();
    for (let n = 0; n < p.length - 1; n++) for (let m = 1; m < p.length; m++) if (p[m] < p[n]) [p[n], p[m]] = [p[m], p[n]];
    return p;
  }
  // Layers in CDP's order (index 0 first), with speed ratios and levels, as stack_preprocess() computes them.
  function stackModel(s, list) {
    let semis;
    if (s.tsrc === 1) semis = cdpSort(list);
    else {
      const mult = ratio(s.interval), n = s.count, r = new Array(n);
      let step = 1;
      if (mult > 1) for (let i = 0; i < n; i++) { r[i] = step; step *= mult; }
      else for (let i = n - 1; i >= 0; i--) { r[i] = step; step *= mult; }
      semis = r.map(x => 12 * Math.log2(x));
    }
    const n = semis.length, k = n - 1, ratios = semis.map(ratio);
    let amps;
    if (Math.abs(s.lean - 1) < 1e-6) amps = new Array(n).fill(s.gain / n);   // flteq
    else {
      amps = new Array(n); amps[0] = s.lean; amps[k] = 1;
      const step = (amps[k] - amps[0]) / k;
      for (let i = 1; i < k; i++) amps[i] = amps[i - 1] + step;
      const sum = amps.reduce((a, b) => a + b, 0);
      amps = amps.map(a => a / sum * s.gain);
    }
    return {semis, ratios, amps, min: Math.min(...ratios), dur: Math.round(s.dur * 10) / 10};
  }
  window.STACK_MODEL = stackModel;
  // MODULE: Stack layers (process-specific). Shows each copy of the source as a bar: its transposition, its level, and
  // where it lies in time, with the attacks lined up at atk-offset. With “List of transpositions” the values are typed here
  // and written as the transpos file.
  CDP.modules.stackLayers = function (ctx) {
    let listText = '0 7 12', panel;
    const list = () => listText.trim().split(/[\s,]+/).filter(Boolean).map(Number);
    const model = () => stackModel(ctx.state, list());
    function problem() {
      if (ctx.state.tsrc !== 1) return '';
      const v = list();
      if (!v.length || v.some(x => !Number.isFinite(x))) return 'Enter the transpositions as numbers (semitones), separated by spaces.';
      const bad = v.find(x => x < -60 || x > 60); if (bad !== undefined) return 'Transposition ' + bad + ' is outside −60 to 60 semitones.';
      if (v.length < 2) return 'Enter at least two transpositions.';
      return '';
    }
    function draw() {
      if (!panel || panel.hidden) return;
      const box = surface('stackPlot'); if (!box) return;
      const {ctx: c, w, h} = box, src = ctx.source;
      if (problem() || !src) { c.fillStyle = '#b8c7c2'; c.font = '12px system-ui'; c.fillText(src ? problem() : 'Load a source to see the layers.', 10, 20); $('stackInfo').textContent = ''; return; }
      const m = model(), n = m.semis.length, d = src.d, off = Math.min(ctx.state.offset, d);
      const attack = off / m.min;                                     // attack time in the output (slowest layer)
      const full = d / m.min, end = m.dur >= 1 ? full : m.dur * full;  // output length
      const span = full * 1.04, x = t => 8 + t / span * (w - 16), rowH = (h - 26) / n, top = Math.max(...m.amps);
      c.font = '11px ui-monospace,monospace';
      m.ratios.forEach((r, i) => {
        const y = h - 18 - (i + 1) * rowH, start = attack - off / r, len = d / r, a = m.amps[i] / top;
        c.fillStyle = 'rgba(214,160,92,' + (.25 + .7 * a) + ')'; c.fillRect(x(start), y + 2, x(start + len) - x(start), rowH - 4);
        c.fillStyle = '#f4efe2'; c.fillText((i + 1) + ': ' + (m.semis[i] >= 0 ? '+' : '−') + fmt(Math.abs(m.semis[i]), 3) + ' st · ' + fmt(m.amps[i], 4), x(start) + 4, y + rowH / 2 + 4);
      });
      c.setLineDash([4, 3]); line(c, x(attack), 0, x(attack), h - 16, '#e9d8a6'); line(c, x(end), 0, x(end), h - 16, '#9ac1b8'); c.setLineDash([]);
      c.fillStyle = '#b8c7c2'; c.fillText('attack ' + fmt(attack, 3) + ' s', x(attack) + 4, h - 4); c.fillText('end ' + fmt(end, 3) + ' s', Math.min(x(end) + 4, w - 90), 12);
      const sorted = m.semis.every((v, i) => !i || v >= m.semis[i - 1]);
      $('stackInfo').textContent = n + ' layers in CDP’s order (1 = first, gets lean) · levels ' + m.amps.map(a => fmt(a, 4)).join(', ') +
        ' · output ' + fmt(end, 3) + ' s' + (ctx.state.tsrc === 1 && !sorted ? ' · CDP’s sort leaves this list out of order' : '') +
        (ctx.state.tsrc === 1 && list().length !== ctx.state.count ? '' : '');
    }
    function mount(holder) {
      panel = el('div', {class: 'data-text', id: 'stackPanel'},
        el('p', {html: '<b>Stack layers</b> <span class="subtle">· each bar is one copy of the source; brighter = louder; the attacks line up at atk-offset</span>'}),
        el('label', {id: 'stackListRow'}, 'Transpositions of the layers (transpos file, semitones −60 to 60, separated by spaces) ',
          el('input', {id: 'stackList', value: listText, size: 40, oninput: e => { listText = e.target.value; ctx.markChanged(); ctx.update(); }})),
        el('canvas', {id: 'stackPlot', class: 'canvas stackplot', 'aria-label': 'Stack layers: transposition, level and timing of each copy'}),
        el('div', {class: 'subtle', id: 'stackInfo', role: 'status'}));
      holder.append(panel);
    }
    return {mount, update() { if (panel) { $('stackListRow').hidden = ctx.state.tsrc !== 1; draw(); } }, render: draw, sourceLoaded: draw, earlyProblem: problem,
      argument(tables) {
        if (ctx.state.tsrc !== 1) return String(ctx.state.interval);
        tables[FILE] = list().join('\n') + '\n'; return FILE;
      },
      loadText(name, text) {
        if (name !== FILE || ctx.state.tsrc !== 1) return undefined;
        const v = (text.match(/[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?/gi) || []);
        if (!v.length) throw Error('No transposition values found.');
        listText = v.join(' '); $('stackList').value = listText; return v.length + ' transpositions';
      },
      count: () => list().length,
      save: () => ({stackList: listText}),
      restore(p) { if (typeof p.stackList === 'string') { listText = p.stackList; if ($('stackList')) $('stackList').value = listText; } }};
  };
  CDP.process({
    key: 'stack', ...MODIFY_CMD('modify', 'stack'), title: 'STACK', processId: 'cdp.modify.stack',
    paths: D.paths('STACK', 'modify stack'), manual: 'stack', output: '-f', dataPanel: true,
    intro: 'Mixes several transposed copies of the source on top of each other, with their attacks lined up. The copies are spaced by a fixed interval or given as a list; lean tilts the levels from the first layer to the last.',
    params: [
      {id: 'tsrc', type: 'choice', label: 'Transposition (transpos)', options: ['Interval between successive layers', 'List of transpositions (file)'], init: 0},
      {id: 'interval', native: 'transpos', type: 'number', desc: 'Interval between successive layers', unit: 'semitones', range: [-60, 60], rangeText: '−60 to 60 semitones', init: 12, activeWhen: s => s.tsrc === 0},
      {id: 'count', native: 'count', type: 'integer', desc: 'Number of layers', range: [2, 32], init: 3,
        disabledWhen: s => s.tsrc === 1, value: (s, c) => s.tsrc === 1 ? c.module('stackLayers').count() : s.count, note: 'with a list: the number of values'},
      {id: 'lean', native: 'lean', type: 'number', desc: 'Level of the first (lowest) layer relative to the last', range: [.01, 100], rangeText: '0.01–100, 1 = all equal', init: 1},
      {id: 'offset', native: 'atk-offset', type: 'number', desc: 'Time of the attack in the source', unit: 's', range: [0, d => d], rangeText: '0–source duration', init: 0},
      {id: 'gain', common: 'gain', native: 'gain', type: 'number', desc: 'Overall gain', range: [.1, 10], rangeText: '0.1–10', init: 1},
      {id: 'dur', native: 'dur', type: 'number', desc: 'Proportion of the output to make', range: [0, 1], rangeText: '0–1, rounded to 0.1 by CDP; 0 = error', init: 1},
      {id: 'see', flag: '-s', type: 'switch', desc: 'Print the layer levels (-s)'},
      {id: 'normalise', flag: '-n', type: 'switch', desc: 'Normalise the output (-n)'}
    ],
    markers: [{id: 'offset', label: 'Attack', get: s => s.offset, set: (s, t, c) => { s.offset = Math.max(0, Math.min(t, c.source.d)); }, scale: (s, k) => { s.offset *= k; }}],
    modules: [{use: 'stackLayers'}],
    argv: ['@module:stackLayers', 'count', 'lean', 'offset', 'gain', 'dur', 'see', 'normalise'],
    check(s) {
      if (Math.round(s.dur * 10) / 10 === 0) return 'dur rounds to 0 (CDP rounds it to steps of 0.1): “You have asked to make NONE of the output!!”';
      return '';
    },
    fitDesc: s => 'The attack time was set for a ' + s.toFixed(3) + ' s source.',
    notes: [
      D.note('STACK-001', 'Engine. CDP sorts a transposition list with a loop that does not always sort (its inner loop starts at the second value each time). The page shows the layers in the order CDP ends up with; lean applies to the first of them.'),
      D.note('STACK-002', 'Documentation. The usage text says lean is “the loudness of the highest component, relative to the lowest”. CDP sets the level of the first layer to lean and the last to 1, so lean is the level of the lowest layer relative to the highest.'),
      D.note('STACK-003', 'With lean 1 every layer gets gain ÷ count and -s prints nothing. dur is rounded to steps of 0.1. When a list is used, CDP takes the number of values as the count (the page passes that number).')
    ]
  });
})();
