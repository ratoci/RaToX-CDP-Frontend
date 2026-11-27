// FILTER BANK · definition for cdp-lib
// CDP: filter bank 1-3 infile outfile Q gain lofrq hifrq       [-ttail] [-sscat] [-d]
//      filter bank 4-6 infile outfile Q gain lofrq hifrq param [-ttail] [-sscat] [-d]
// The bands come from the mode (defs/bank-frqs.js); engine-fault layer: defs/bank-faults.js.
// Ranges from the CDP8 source (tklib1.c, filtcon.h, fltpcon.c) and checked with cdp-wasm 0.7.0.
const BANK_MODE_PARAM = {4: 'offset', 5: 'count', 6: 'interval'};
CDP.process({
  key: 'bank', program: 'filter', argv0: 'bank', title: 'BANK', processId: 'cdp.filter.bank',
  paths: {cdp: 'Time domain › FILTER › BANK', soundshaper: 'not yet verified', command: 'filter bank'},
  manual: 'bank', engine: ['filter'], output: '-f',
  intro: 'A bank of resonant filters whose frequencies CDP computes from a rule: a harmonic or subharmonic series, a harmonic series with an offset, or equal steps between two frequencies. Every band has level 1. Q sets how narrowly the bands are tuned and may change over the source.',
  modes: [{label: 'Harmonic series over lofrq'}, {label: 'Odd harmonics over lofrq'}, {label: 'Subharmonic series below hifrq'},
    {label: 'Harmonic series with offset'}, {label: 'Equal steps, number of filters'}, {label: 'Equal steps, interval in semitones'}],
  timeline: {sourceClock: true},
  params: [
    {id: 'q', native: 'Q', type: 'curve', desc: 'Filter Q', range: [.001, 10000], rangeText: '0.001–10000', note: 'higher = narrower bands', init: 20, view: [1, 200]},
    {id: 'gain', native: 'gain', type: 'number', desc: 'Overall gain', range: [.001, 10000], rangeText: '0.001–10000', note: 'no effect: CDP normalises the output (BANK-001)', init: 1, common: 'gain'},
    {id: 'lof', native: 'lofrq', type: 'number', desc: 'Low frequency', unit: 'Hz', range: [.1, (_d, r) => r / 2], rangeText: '0.1 Hz to nyquist', init: 100},
    {id: 'hif', native: 'hifrq', type: 'number', desc: 'High frequency', unit: 'Hz', range: [.1, (_d, r) => r / 2], rangeText: '0.1 Hz to nyquist, not reached', init: 4000},
    {id: 'offset', native: 'param', type: 'number', desc: 'Offset added to each harmonic', unit: 'Hz', range: [(_d, r) => -r / 2, (_d, r) => r / 2], rangeText: '± nyquist; not added to the first band', init: 40, modes: [4]},
    {id: 'count', native: 'param', type: 'integer', desc: 'Number of filters', range: [1, 2000], init: 8, modes: [5]},
    {id: 'interval', native: 'param', type: 'number', desc: 'Interval between filters', unit: 'semitones', range: [.25, 96], rangeText: '0.25–96 semitones', init: 5, modes: [6]},
    {id: 'tail', native: 'tail', flag: '-t', type: 'number', desc: 'Decay tail', unit: 's', range: [0, 20], note: '0 = until below −96 dB (BANK-005)', init: 1},
    {id: 'scat', native: 'scat', flag: '-s', type: 'number', desc: 'Random scatter of the frequencies', range: [0, 1], rangeText: '0–1', note: 'different on every render (BANK-004)', init: 0, omitWhen: s => s.scat === 0},
    {id: 'double', flag: '-d', type: 'switch', desc: 'Double filtering'}
  ],
  modules: [{use: 'bankPreview', q: 'q', double: 'double', relative: true,
    bands: ctx => window.BANK_FRQS(ctx.mode, ctx.state.lof, ctx.state.hif, window.BANK_PARAM(ctx.state, ctx.mode)),
    caption: ctx => (ctx.state.lof > ctx.state.hif ? 'lofrq is above hifrq: CDP swaps them. ' : '') + (ctx.state.scat > 0 ? 'Scatter ' + CDP.util.fmt(ctx.state.scat, 4) + ' moves every band except the first and last by a random amount on each render; the plot shows them unscattered (BANK-004). ' : '') + 'CDP rescales the output, so only the shape of the curve is known (BANK-001).'}],
  argv: ['q', 'gain', 'lof', 'hif', 'offset', 'count', 'interval', 'tail', 'scat', 'double'],
  check: (s, c) => window.BANK_FAULTS ? window.BANK_FAULTS.check(c) : '',
  notes: [
    {id: 'BANK-001', text: 'Gain has no effect. Since 2012 BANK filters the whole source once to measure the output peak, then sets the gain to (input peak ÷ that output peak) × gain, which cancels the gain. In cdp-wasm 0.7.0 gains 0.5, 1 and 2 write identical samples. The output peak is close to the input peak, not equal: the measuring pass leaves the filters ringing into the real pass (input peak 0.424; output 0.457 at Q 20, 0.519 at Q 200, 0.391 at Q 2000).'},
    {id: 'BANK-002', text: 'Mode 4 offset. The first band stays at lofrq; the offset is added to the second band and above (lofrq × n + offset). The count also stops when lofrq × n + offset reaches hifrq, so lofrq + offset at or above hifrq gives “Too few filters”.'},
    {id: 'BANK-003', text: 'Mode 4 negative offset. An offset below −2 × lofrq puts bands below 0 Hz. The resonator for a negative frequency is unstable and CDP writes clipped noise; the page blocks the render (engine-fault layer, defs/bank-faults.js).'},
    {id: 'BANK-004', text: 'Scatter (-s). CDP seeds its random generator from the clock in seconds, with no seed option, so two renders with scatter differ and none can be repeated. The first and last bands are never scattered. The plot and list show the bands before scatter.'},
    {id: 'BANK-005', text: 'Tail. -t0 does not mean “no tail”: CDP then keeps writing until the output falls below −96 dB, checking one buffer at a time. With BANK the result is long and hard to predict: 4 s of tail at Q 20 and about 10 s at Q 2000 for a 2 s mono source at 44.1 kHz. A value above 0 adds exactly that many seconds. -t is in the usage text but not in the HTML manual.'},
    {id: 'BANK-006', text: 'Frequency limits. The usage text gives 0 to sample rate / 3 and the HTML manual 10 Hz to sample rate / 3; the engine accepts 0.1 Hz to the nyquist frequency, and the editor uses the engine limits. hifrq itself is never a band (the series stops below it), and in mode 5 the top band is one step below hifrq. An inverted range is swapped. At most 2000 bands.'}
  ],
  readout: (s, c) => { const m = c.module('bankPreview'), n = m.hz.length; return n ? n + ' band' + (n === 1 ? '' : 's') + ' · ' + CDP.util.fmt(m.hz[0], 3) + ' to ' + CDP.util.fmt(m.hz[n - 1], 3) + ' Hz · Q at cursor ' + CDP.util.fmt(c.curves.atCursor('q'), 5) : ''; }
});
