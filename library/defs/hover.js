// EXTEND HOVER · definition for cdp-lib
// CDP: hover hover infile outfile frq loc frqrand locrand splice dur
// loc is a source position: a click on the source sets it at the timeline cursor.
// The splice must be shorter than half the shortest traversal, so its limit follows the highest frequency.
(function () {
  const {$, el, fmt, clamp, line} = CDP.util;
  // MODULE: splice limit. The splice cannot be longer than one traverse at the highest rate.
  CDP.modules.hoverSplice = function (ctx) {
    // Longest splice in samples and milliseconds, for the current source and rate.
    function limit() {
      const s = ctx.source, peak = ctx.curves.highest('frq');
      const traverse = clamp(Math.round(s.rate / peak), 4, s.samples.length * 2), maxSamples = Math.floor((traverse - 1) / 2);
      return {peak, maxSamples, ms: Math.min(100, 1000 * maxSamples / s.rate)};
    }
    const invalid = () => { const v = ctx.state.splice; return !Number.isFinite(v) || v < 0 || v > 100 || Math.round(v * ctx.source.rate / 1000) > limit().maxSamples; };
    function mount(holder) {
      const spot = $('f-splice')?.closest('label');   // beside the splice field, as in the single-file editor
      const parts = [el('span', {id: 'limit', class: 'subtle'}), el('button', {id: 'fit', hidden: true, text: 'Use maximum'})];
      if (spot) spot.after(...parts); else holder.append(...parts);
      $('fit').onclick = () => { ctx.state.splice = limit().ms; ctx.touch('splice'); ctx.sync(); ctx.markChanged(); ctx.update(); };
    }
    function update() {
      if (!ctx.source || !ctx.curves) { $('limit').textContent = ''; $('fit').hidden = true; return; }
      const {peak, ms} = limit();
      $('limit').textContent = 'Peak ' + fmt(peak) + ' Hz · max ' + fmt(ms, 6) + ' ms'; $('fit').hidden = !invalid();
    }
    // The nominal read: about 1 / (2 × frq) wide, centred on the location.
    function drawSource(box) {
      const s = ctx.source, c = ctx.curves; if (!c) return;
      const {ctx: g, w, h} = box, loc = c.atCursor('loc'), span = .5 / c.atCursor('frq'), left = Math.max(0, loc - span / 2);
      g.fillStyle = '#56664b88'; g.fillRect(left / s.d * w, 0, Math.min(span, s.d - left) / s.d * w, h);
      line(g, loc / s.d * w, 0, loc / s.d * w, h, '#ffb178', 2);
      $('locread').textContent = 'Location  ' + fmt(loc, 5) + ' s';
    }
    return {mount, update, drawSource, problem: () => invalid() ? 'Splice exceeds the available range or is invalid. Edit it or use the maximum.' : ''};
  };
  // Presets saved by the single-file HOVER editor (process 'cdp.hover', spliceMs, durationSeconds).
  window.HOVER_IMPORT = function (p, ctx, current) {
    if (p?.process !== 'cdp.hover') return p;
    const e = p.editor || {}, now = current();
    if (!e.axes || typeof e.axes !== 'object') throw Error('Invalid or unsupported HOVER preset. Current settings retained.');
    const parameters = {};
    for (const id of ['frq', 'loc', 'frqrand', 'locrand']) {
      const q = p.parameters?.[id];
      if (!q || !['fixed', 'curve'].includes(q.mode) || !Array.isArray(q.points)) throw Error('Invalid or unsupported HOVER preset. Current settings retained.');
      parameters[id] = {value: q.fixed, curve: q.mode === 'curve', points: q.points, axis: e.axes[id] ?? null, distribution: q.distribution ?? null};
    }
    return {version: 1, process: 'cdp.extend.hover', name: p.name, mode: 1, reference: p.reference, parameters: {splice: p.spliceMs},
      automation: {...now.automation, duration: p.durationSeconds, bpm: e.bpm, unit: e.unit, grid: e.grid, snap: e.snap, sampling: e.sampling || 'adaptive',
        layout: ['all', 'main', 'pairs'].includes(e.layout) ? e.layout : 'all', parameters}};
  };
})();
CDP.process({
  key: 'hover', program: 'hover', argv0: 'hover', title: 'HOVER', processId: 'cdp.extend.hover',
  paths: {cdp: 'Time domain › EXTEND › HOVER', soundshaper: 'Soundfile › EXTEND/SEGMENT › HOVER › Hover', command: 'hover hover'},
  manual: 'hover', engine: ['hover'], output: '-f', mono: true,
  intro: 'Click or drag on the source to set Location at the automation cursor. The shaded span shows the nominal read, about 1 / (2 × frq) wide around the location. Drift, splice overlap and random variation change the actual traversal.',
  timeline: {native: 'dur', desc: 'Target output', unit: 's', range: [0, 32767], init: 8, sourceLocation: 'loc'},
  params: [
    {id: 'splice', native: 'splice', type: 'number', desc: 'Splice', unit: 'ms', range: [0, 100], init: 2, common: 'splice'},
    {id: 'frq', native: 'frq', type: 'curve', desc: 'Frequency', unit: 'Hz', range: [d => .5 / d, (d, r) => r / 2], rangeText: '0.5 / source duration to half the sample rate', init: (d, r) => clampHz(20, d, r), view: (d, r) => [Math.max(.5 / d, .25), Math.min(r / 2, 50)]},
    {id: 'loc', native: 'loc', type: 'curve', desc: 'Source location', unit: 's', range: [0, d => d], rangeText: '0–source duration', init: d => d / 2},
    {id: 'frqrand', native: 'frqrand', type: 'curve', desc: 'Frequency variation', range: [0, 1], init: 0},
    {id: 'locrand', native: 'locrand', type: 'curve', desc: 'Location variation', range: [0, 1], init: 0}
  ],
  groups: {main: {'Main': ['frq', 'loc'], 'Variation': ['frqrand', 'locrand']}, pairs: {'Frequency family': ['frq', 'frqrand'], 'Location family': ['loc', 'locrand']}},
  groupLabels: {main: 'Main / variation', pairs: 'Location / frequency families'},
  modules: [{use: 'hoverSplice'}],
  argv: ['frq', 'loc', 'frqrand', 'locrand', 'splice', '@duration'],
  tableNumber: n => n.toFixed(12),
  importPreset: (p, ctx, current) => HOVER_IMPORT(p, ctx, current)
});
function clampHz(v, d, r) { return Math.min(r / 2, Math.max(.5 / d, v)); }
