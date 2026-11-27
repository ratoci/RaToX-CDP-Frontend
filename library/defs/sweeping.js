// FILTER SWEEPING · definition for cdp-lib
// CDP: filter sweeping mode infile outfile acuity gain lofrq hifrq sweepfrq [-ttail] [-pphase]
// Modes as the engine outputs them (as VARIABLE-001): 1 notch, 2 band-pass, 3 low-pass, 4 high-pass.
// Filter: VARIABLE_RESPONSE; sweep: SWEEP_PATH (defs/filter-response.js). Engine-fault layer: defs/sweeping-faults.js.
// Ranges from the CDP8 source (tklib1.c, filtcon.h) and checked with cdp-wasm 0.7.0.
(function () {
  const MINSWEEP = .0001;   // FLT_MINSWEEP: CDP replaces a sweep frequency of 0
  let cache = null, key = '';
  // The sweep path CDP will follow, once per 128-sample block, over the source and the tail.
  window.SWEEPING_PATH = function (ctx) {
    const c = ctx.curves; if (!c) return null;
    const rows = id => c.rows(id).map(n => ({t: n.t, v: id === 'swp' && Math.abs(n.v) < 1e-12 ? MINSWEEP : n.v}));
    const r = {lo: rows('lof'), hi: rows('hif'), swp: rows('swp')}, end = ctx.d + (ctx.state.tail > 0 ? ctx.state.tail : 0);
    const k = JSON.stringify([r, ctx.state.phase, ctx.rate, end]); if (k === key) return cache;
    key = k; cache = window.SWEEP_PATH(r, ctx.state.phase, ctx.rate, end, MINSWEEP); return cache;
  };
  // Page module: the sweep path over time (frequency on a log scale), with lofrq and hifrq and the timeline cursor.
  CDP.modules.sweepPath = function (ctx) {
    const {$, surface, line, fmt, seconds, el} = CDP.util;
    function draw() {
      const box = surface('sweepPlot'), path = window.SWEEPING_PATH(ctx); if (!box || !path) return;
      const {ctx: g, w, h} = box, n = path.times.length, end = path.times[n - 1] || 1, nyq = ctx.rate / 2;
      let lo = Infinity, hi = 0; for (const f of path.frq) { lo = Math.min(lo, Math.abs(f)); hi = Math.max(hi, Math.abs(f)); }
      lo = Math.max(10, lo / 1.5); hi = Math.min(nyq, Math.max(hi * 1.5, lo * 4));
      const X = t => t / end * w, Y = f => h - 4 - Math.log(Math.max(f, lo) / lo) / Math.log(hi / lo) * (h - 8);
      g.fillStyle = '#172e31'; g.fillRect(0, 0, w, h); g.font = '11px ui-monospace, monospace';
      for (let f = 10; f <= hi; f *= 10) for (const m of [1, 2, 5]) { const v = f * m; if (v < lo || v > hi) continue; line(g, 0, Y(v), w, Y(v), '#2b4a4e', 1); g.fillStyle = '#7fa5a8'; g.fillText(fmt(v, 5) + ' Hz', 4, Y(v) - 2); }
      if (ctx.d < end) { g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(X(ctx.d), 0, w - X(ctx.d), h); g.fillStyle = '#7fa5a8'; g.fillText('tail', X(ctx.d) + 4, h - 6); }
      const trace = (fn, ink, width) => { g.beginPath(); for (let i = 0; i <= w; i++) { const t = i / w * end, y = Y(fn(t)); i ? g.lineTo(i, y) : g.moveTo(i, y); } g.strokeStyle = ink; g.lineWidth = width; g.stroke(); };
      trace(t => ctx.curves.valueAt('lof', t), '#9cc5d6', 1); trace(t => ctx.curves.valueAt('hif', t), '#9cc5d6', 1);
      g.beginPath(); for (let k = 0; k < n; k += Math.max(1, Math.floor(n / (w * 4)))) { const x = X(path.times[k]), y = Y(Math.abs(path.frq[k])); k ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.strokeStyle = '#f0a050'; g.lineWidth = 1.6; g.stroke();
      const t = ctx.curves.cursor; line(g, X(t), 0, X(t), h, '#d8ffff', 1);
      $('sweepInfo').textContent = 'Orange: the filter frequency CDP sets every 128 samples, from lofrq, hifrq, sweepfrq and phase (getfrq(), filters0.c). Blue: lofrq and hifrq. At the cursor (' + seconds(t) + '): ' + fmt(path.at(t), 6) + ' Hz.';
    }
    function mount(holder) {
      holder.append(el('div', {class: 'filterbank', html: '<h3>Sweep path</h3><canvas id="sweepPlot" class="canvas bankplot" aria-label="Sweep path over time"></canvas><div class="subtle" id="sweepInfo"></div>'}));
      new ResizeObserver(draw).observe($('sweepPlot'));
    }
    return {mount, render: draw, update: draw, laneOverlay: draw, sourceLoaded: draw};
  };
})();
CDP.process({
  key: 'sweeping', program: 'filter', argv0: 'sweeping', title: 'SWEEPING', processId: 'cdp.filter.sweeping',
  plotsBesideTimeline: true,
  paths: {cdp: 'Time domain › FILTER › SWEEPING', soundshaper: 'not yet verified', command: 'filter sweeping'},
  manual: 'sweeping', engine: ['filter'], output: '-f',
  intro: 'One state-variable filter whose frequency sweeps up and down between lofrq and hifrq, sweepfrq times per second. The same filter as VARIABLE; the modes are listed as the engine outputs them (SWEEPING-001).',
  modes: [{label: 'Notch (band reject)'}, {label: 'Band-pass'}, {label: 'Low-pass'}, {label: 'High-pass'}],
  timeline: {sourceClock: true},
  params: [
    {id: 'acuity', native: 'acuity', type: 'curve', desc: 'Acuity', range: [.0001, 1], rangeText: '0.0001–1', note: 'smaller = narrower', init: .05, view: [.0001, 1]},
    {id: 'gain', native: 'gain', type: 'number', desc: 'Overall gain', range: [.001, 10000], rangeText: '0.001–10000', note: 'rule of thumb: acuity (1/3)ⁿ → gain (2/3)ⁿ', init: 1, common: 'gain'},
    {id: 'lof', native: 'lofrq', type: 'curve', desc: 'Low frequency', unit: 'Hz', range: [.1, (_d, r) => r / 2], rangeText: '0.1 Hz to nyquist', init: 200, view: [20, 8000], pitch: 'hz'},
    {id: 'hif', native: 'hifrq', type: 'curve', desc: 'High frequency', unit: 'Hz', range: [.1, (_d, r) => r / 2], rangeText: '0.1 Hz to nyquist', init: 3000, view: [20, 8000], pitch: 'hz'},
    {id: 'swp', native: 'sweepfrq', type: 'curve', desc: 'Sweep frequency', unit: 'Hz', range: [0, 200], rangeText: '0–200 Hz', note: 'sweeps per second; once over the source = 1 ÷ (2 × duration)', init: .5, view: [0, 4]},
    {id: 'tail', native: 'tail', flag: '-t', type: 'number', desc: 'Decay tail', unit: 's', range: [0, 20], note: '0 = until the output falls below −96 dB', init: 1},
    {id: 'phase', native: 'phase', flag: '-p', type: 'number', desc: 'Start of the sweep', range: [0, 1], rangeText: '0–1', note: '0 = lofrq rising, 0.5 = hifrq falling', init: .25, omitWhen: s => s.phase === .25}
  ],
  modules: [
    {use: 'responsePlot', label: 'Filter response at the timeline cursor',
      response: (f, ctx) => { const p = window.SWEEPING_PATH(ctx); return window.VARIABLE_RESPONSE(ctx.mode, f, ctx.curves.atCursor('acuity'), Math.abs(p ? p.at(ctx.curves.cursor) : 1000), 1, ctx.rate); },
      gain: ctx => ctx.state.gain,
      markers: ctx => { const p = window.SWEEPING_PATH(ctx), t = ctx.curves.cursor; return [{f: p ? Math.abs(p.at(t)) : 0, label: 'frq ' + CDP.util.fmt(p ? p.at(t) : 0, 5) + ' Hz'}, {f: ctx.curves.atCursor('lof'), label: 'lofrq'}, {f: ctx.curves.atCursor('hif'), label: 'hifrq'}]; },
      info: ctx => 'Orange: response at ' + CDP.util.seconds(ctx.curves.cursor) + ' (acuity ' + CDP.util.fmt(ctx.curves.atCursor('acuity'), 4) + '), from the CDP filter equations. 0 dB = unchanged level.'},
    {use: 'sweepPath'}],
  argv: ['acuity', 'gain', 'lof', 'hif', 'swp', 'tail', 'phase'],
  check: (s, c) => window.SWEEPING_FAULTS ? window.SWEEPING_FAULTS.check(c, window.SWEEPING_PATH(c)) : '',
  notes: [
    {id: 'SWEEPING-001', text: 'Mode order. The HTML manual gives 1 high-pass, 2 low-pass, 3 band-pass, 4 notch. SWEEPING uses multifilter() like VARIABLE (VARIABLE-001), so the engine outputs 1 notch, 2 band-pass, 3 low-pass, 4 high-pass, as the usage text says. This page labels the modes by the engine output.'},
    {id: 'SWEEPING-002', text: 'Sweep frequency. The usage text and manual say “to sweep once over the source, set sweepfrq to infile duration / 2”. sweepfrq is in cycles per second: one sweep from lofrq to hifrq over the source needs sweepfrq = 1 ÷ (2 × duration), with phase 0 (up) or 0.5 (down). The manual also gives “infile duration / 2” as the default; there is no default, the value is required.'},
    {id: 'SWEEPING-003', text: 'Instability. The state-variable filter becomes unstable above a frequency that depends on the acuity (VARIABLE-002), and CDP then writes invalid (NaN) samples. MODIFIED EDITOR: the fault layer defs/sweeping-faults.js follows the sweep path and blocks settings that reach that limit.'},
    {id: 'SWEEPING-004', text: 'Sweep shape. Every 128 samples CDP sets frq = lofrq + (hifrq − lofrq) × (cos θ + 1) ÷ 2 and advances θ by 2π × sweepfrq × 128 ÷ sample rate (getfrq(), filters0.c). The sweep is a cosine in Hz, not in pitch, so it spends longer near hifrq than a pitch sweep would. lofrq above hifrq reverses the sweep. Breakpoint values move by a constant ratio per block. The Sweep path plot follows the same rule and matches renders within a third of a semitone.'},
    {id: 'SWEEPING-005', text: 'Ranges. The manual gives lofrq and hifrq from 10 Hz; the engine accepts 0.1 Hz to nyquist. -t tail is accepted though not documented (default 1 s, 0–20 s; 0 means “until the output falls below −96 dB”). A sweep frequency of 0 is replaced by 0.0001 Hz.'},
    {id: 'SWEEPING-006', text: 'Overflow. As in VARIABLE (VARIABLE-005), when a sample exceeds ±1 CDP lowers the gain by 0.9999 and counts an overflow (shown in the log). With small acuity the band-pass and low-pass modes boost strongly; reduce the gain.'}
  ],
  readout: (s, c) => { const p = window.SWEEPING_PATH(c); return p ? 'At cursor · frq ' + CDP.util.fmt(p.at(c.curves.cursor), 6) + ' Hz · acuity ' + CDP.util.fmt(c.curves.atCursor('acuity'), 4) : ''; }
});
