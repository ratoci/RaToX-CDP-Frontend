// FILTER LOHI · definition for cdp-lib
// CDP: filter lohi mode infile outfile attenuation pass-band stop-band [-ttail] [-sprescale]
// Response and filter design ported in defs/filter-response.js (LOHI_DESIGN, LOHI_RESPONSE).
// Ranges from the CDP8 source (tklib1.c, filtcon.h) and checked with cdp-wasm 0.7.0.
(function () {
  const hz = m => 440 * 2 ** ((m - 69) / 12), midi = f => 69 + 12 * Math.log2(f / 440);
  const edges = (s, mode) => mode === 2 ? [hz(s.passMidi), hz(s.stopMidi)] : [s.pass, s.stop];
  window.LOHI_PAGE = {hz, midi, edges, design: (s, c) => { const [p, q] = edges(s, c.mode); return window.LOHI_DESIGN(s.atten, p, q, c.rate); }};
})();
CDP.process({
  key: 'lohi', program: 'filter', argv0: 'lohi', title: 'LOHI', processId: 'cdp.filter.lohi',
  plotsBesideTimeline: true,
  paths: {cdp: 'Time domain › FILTER › LOHI', soundshaper: 'not yet verified', command: 'filter lohi'},
  manual: 'lohi', engine: ['filter'], output: '-f',
  intro: 'A low-pass or high-pass filter set by two edges: the last frequency passed and the first frequency stopped. If the stop-band is above the pass-band the filter is a low-pass, otherwise a high-pass. CDP derives a filter order from the attenuation and the two edges, but applies only one 2nd-order section (LOHI-002): the plot shows what the engine does.',
  modes: [{label: 'Edges in Hz'}, {label: 'Edges as MIDI notes'}],
  // LOHI-001: CDP mode 2 never converts the notes to Hz. The page sends mode 1 with the notes converted.
  engineMode: () => 1,
  params: [
    {id: 'atten', native: 'attenuation', type: 'number', desc: 'Attenuation', unit: 'dB', range: [-96, 0], rangeText: '0 to −96 dB', note: 'sets the order CDP reports (LOHI-002)', init: -60},
    {id: 'pass', native: 'pass-band', type: 'number', desc: 'Pass-band edge', unit: 'Hz', range: [.1, (_d, r) => r / 2], rangeText: '0.1 Hz to nyquist', init: 1000, modes: [1]},
    {id: 'stop', native: 'stop-band', type: 'number', desc: 'Stop-band edge', unit: 'Hz', range: [.1, (_d, r) => r / 2], rangeText: '0.1 Hz to nyquist', note: 'above pass-band = low-pass', init: 1500, modes: [1]},
    {id: 'passMidi', native: 'pass-band', type: 'number', desc: 'Pass-band edge', unit: 'MIDI', range: [-76.2, 127], rangeText: '−76.2 to 127 (0.1 Hz up)', init: 84, modes: [2],
      value: s => CDP.util.cdpNumber(window.LOHI_PAGE.hz(s.passMidi))},
    {id: 'stopMidi', native: 'stop-band', type: 'number', desc: 'Stop-band edge', unit: 'MIDI', range: [-76.2, 127], rangeText: '−76.2 to 127', note: 'above pass-band = low-pass', init: 91, modes: [2],
      value: s => CDP.util.cdpNumber(window.LOHI_PAGE.hz(s.stopMidi))},
    {id: 'tail', native: 'tail', flag: '-t', type: 'number', desc: 'Decay tail', unit: 's', range: [0, 20], note: '0 = until the output falls below −96 dB', init: 1},
    {id: 'prescale', native: 'prescale', flag: '-s', type: 'number', desc: 'Input gain', range: [.005, 200], rangeText: '0.005–200', note: 'CDP default 0.9', init: .9, omitWhen: s => s.prescale === .9}
  ],
  modules: [{use: 'responsePlot', label: 'Filter response',
    response: (f, ctx) => window.LOHI_RESPONSE(f, window.LOHI_PAGE.design(ctx.state, ctx), 1, ctx.rate),
    gain: ctx => ctx.state.prescale, gainLabel: 'Input gain (prescale)',
    handles: ['pass', 'stop'].map(k => ({id: c => c.mode === 2 ? k + 'Midi' : k, name: k + '-band',
      toHz: (v, c) => c.mode === 2 ? window.LOHI_PAGE.hz(v) : v, fromHz: (f, c) => c.mode === 2 ? window.LOHI_PAGE.midi(f) : f})),
    info: ctx => { const d = window.LOHI_PAGE.design(ctx.state, ctx); return 'Orange: the ' + (d.low ? 'low-pass' : 'high-pass') + ' response CDP produces: one 2nd-order section (12 dB per octave), although it reports order ' + (Number.isFinite(d.order) ? d.order : 'undefined') + ' (LOHI-002). From the CDP filter equations; matches white-noise renders. 0 dB = unchanged level.'; }}],
  argv: ['atten', 'pass', 'passMidi', 'stop', 'stopMidi', 'tail', 'prescale'],
  notes: [
    {id: 'LOHI-001', text: 'MIDI mode does not work. In mode 2 CDP calls miditohz() on the two edges but discards the result (fltpcon.c), so the MIDI numbers are used as Hz: pass-band 84 and stop-band 72 give a high-pass at 84 Hz. MODIFIED EDITOR, solved the CDP way: in mode 2 the page converts the notes to Hz and runs CDP mode 1, which gives what mode 2 is meant to do.'},
    {id: 'LOHI-002', text: 'The filter order is not applied. CDP computes an order from the attenuation and the two edges and prints it (for example “Order of filter is 16”), then runs that many 2nd-order sections, but every section receives the original input and only the last section’s output is kept (lphp_filt_chan, filters0.c). The result is one 2nd-order Butterworth section with a 12 dB-per-octave slope, and the attenuation in the stop-band is far below the value set. Checked with white-noise renders (within 0.02 dB of this model). The plot shows the response CDP produces; the attenuation only moves which section is last, which shifts the corner slightly.'},
    {id: 'LOHI-003', text: 'Documentation. The usage text and manual do not list -t (decay tail, 0–20 s, default 1 s). The prescale default is 0.9 (−0.9 dB), not 1. Pass-band equal to stop-band is treated as a high-pass and CDP prints “Order of filter is 0”.'}
  ],
  readout: (s, c) => { const d = window.LOHI_PAGE.design(s, c), [p, q] = window.LOHI_PAGE.edges(s, c.mode); return (d.low ? 'Low-pass' : 'High-pass') + ' · pass-band ' + CDP.util.fmt(p, 6) + ' Hz: ' + CDP.util.fmt(20 * Math.log10(window.LOHI_RESPONSE(p, d, 1, c.rate)), 3) + ' dB · stop-band ' + CDP.util.fmt(q, 6) + ' Hz: ' + CDP.util.fmt(20 * Math.log10(window.LOHI_RESPONSE(q, d, 1, c.rate)), 3) + ' dB (asked: ' + s.atten + ' dB)'; }
});
