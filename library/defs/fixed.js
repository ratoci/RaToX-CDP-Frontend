// FILTER FIXED · definition for cdp-lib
// CDP: filter fixed 1-2 infile outfile        boost/cut freq [-ttail] [-sprescale]
//      filter fixed 3   infile outfile bwidth boost/cut freq [-ttail] [-sprescale]
// Response: Andy Moorer's 2nd-order shelving and presence filters, ported in defs/filter-response.js.
// Ranges from the CDP8 source (tklib1.c, filtcon.h) and checked with cdp-wasm 0.7.0.
CDP.process({
  key: 'fixed', program: 'filter', argv0: 'fixed', title: 'FIXED', processId: 'cdp.filter.fixed',
  plotsBesideTimeline: true,
  paths: {cdp: 'Time domain › FILTER › FIXED', soundshaper: 'not yet verified', command: 'filter fixed'},
  manual: 'fixed', engine: ['filter'], output: '-f',
  intro: 'One fixed 2nd-order filter: a shelf that boosts or cuts everything below or above a frequency, or a band boosted or cut around it. The slope is fixed by the design; only the frequency, the amount and (mode 3) the bandwidth can be set.',
  modes: [{label: 'Boost or cut below the frequency (low shelf)'}, {label: 'Boost or cut above the frequency (high shelf)'}, {label: 'Boost or cut a band around the frequency'}],
  params: [
    {id: 'bw', native: 'bwidth', type: 'number', desc: 'Bandwidth', unit: 'Hz', range: [.001, (_d, r) => r / 2], rangeText: '0.001 Hz to nyquist', init: 200, modes: [3]},
    {id: 'boost', native: 'boost/cut', type: 'number', desc: 'Boost or cut', unit: 'dB', range: [-96, 36], rangeText: '−96 to 36 dB', note: 'negative = cut', init: 6},
    {id: 'frq', native: 'freq', type: 'number', desc: 'Filter frequency', unit: 'Hz', range: [.1, (_d, r) => r / 2], rangeText: '0.1 Hz to nyquist', init: 1000},
    {id: 'tail', native: 'tail', flag: '-t', type: 'number', desc: 'Decay tail', unit: 's', range: [0, 20], note: '0 = until the output falls below −96 dB', init: 1},
    {id: 'prescale', native: 'prescale', flag: '-s', type: 'number', desc: 'Input gain', range: [.005, 200], rangeText: '0.005–200', init: 1, omitWhen: s => s.prescale === 1}
  ],
  modules: [{use: 'responsePlot', label: 'Filter response',
    response: (f, ctx) => window.FIXED_RESPONSE(f, ctx.mode, ctx.state.boost, ctx.state.frq, ctx.state.bw, 1, ctx.rate),
    gain: ctx => ctx.state.prescale, gainLabel: 'Input gain (prescale)',
    handles: [{id: 'frq', name: 'freq'}],
    markers: ctx => ctx.mode === 3 ? [{f: ctx.state.frq - ctx.state.bw / 2, label: ''}, {f: ctx.state.frq + ctx.state.bw / 2, label: 'bandwidth'}] : [],
    info: ctx => 'Orange: response from the CDP filter equations' + (Math.abs(ctx.state.boost) < 6 ? '; below 6 dB of boost or cut, the edge is where half the boost (in dB) is reached' : '; the edge is where the response is 3 dB from the full boost or cut') + ' (FIXED-002). 0 dB = unchanged level.'}],
  argv: ['bw', 'boost', 'frq', 'tail', 'prescale'],
  notes: [
    {id: 'FIXED-001', text: 'Documentation. The manual omits -t (decay tail, 0–20 s, default 1 s; 0 means “until the output falls below −96 dB”) and gives no ranges. Engine ranges: boost/cut −96 to 36 dB, frequency 0.1 Hz to nyquist, bandwidth 0.001 Hz to nyquist, prescale 0.005 to 200.'},
    {id: 'FIXED-002', text: 'Filter shape. Each mode is one 2nd-order filter (Andy Moorer’s shelving and presence designs, fltpcon.c). The frequency is the edge of the shelf or the centre of the band: for boosts or cuts under 6 dB it is where half the boost (in dB) is reached; otherwise it is 3 dB from the full boost or cut. The plot uses the same equations and matches white-noise renders within 0.01 dB.'},
    {id: 'FIXED-003', text: 'Prescale (-s) multiplies the input before the filter, so it changes the whole output level. It is shown in the caption, not in the curve.'}
  ],
  readout: (s, c) => 'At ' + CDP.util.fmt(s.frq, 6) + ' Hz: ' + CDP.util.fmt(20 * Math.log10(window.FIXED_RESPONSE(s.frq, c.mode, s.boost, s.frq, s.bw, 1, c.rate)), 3) + ' dB · at 20 Hz: ' + CDP.util.fmt(20 * Math.log10(window.FIXED_RESPONSE(20, c.mode, s.boost, s.frq, s.bw, 1, c.rate)), 3) + ' dB · at ' + CDP.util.fmt(c.rate / 2 * .95, 5) + ' Hz: ' + CDP.util.fmt(20 * Math.log10(window.FIXED_RESPONSE(c.rate / 2 * .95, c.mode, s.boost, s.frq, s.bw, 1, c.rate)), 3) + ' dB'
});
