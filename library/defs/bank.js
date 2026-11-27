// FILTER BANK · definition for cdp-lib
// CDP: filter bank 1-3 infile outfile Q gain lofrq hifrq       [-ttail] [-sscat] [-d]
//      filter bank 4-6 infile outfile Q gain lofrq hifrq param [-ttail] [-sscat] [-d]
// The bands come from the mode (defs/bank-frqs.js); engine-fault layer: defs/bank-faults.js.
// Ranges from the CDP8 source (tklib1.c, filtcon.h, fltpcon.c) and checked with cdp-wasm 0.7.0.
CDP.process({
  key: 'bank', program: 'filter', argv0: 'bank', title: 'BANK', processId: 'cdp.filter.bank',
  plotsBesideTimeline: true,
  paths: {cdp: 'Time domain › FILTER › BANK', soundshaper: 'not yet verified', command: 'filter bank'},
  manual: 'bank', engine: ['filter'], output: '-f',
  intro: 'A bank of resonant filters whose frequencies CDP computes from a rule: a harmonic or subharmonic series, a harmonic series with an offset, or equal steps between two frequencies. Every band has level 1. Q sets how narrowly the bands are tuned and may change over the source.',
  modes: [{label: 'Harmonic series over lofrq'}, {label: 'Odd harmonics over lofrq'}, {label: 'Subharmonic series below hifrq'},
    {label: 'Harmonic series with offset'}, {label: 'Equal steps, number of filters'}, {label: 'Equal steps, interval in semitones'}],
  timeline: {sourceClock: true},
  params: [
    {id: 'q', native: 'Q', type: 'curve', desc: 'Filter Q', range: [.001, 10000], rangeText: '0.001–10000', note: 'higher = narrower bands', init: 20, view: [1, 200],
      tableRows: (rows, s, c) => window.BANK_Q_PASSES ? window.BANK_Q_PASSES(rows, s, c) : rows,   // BANK-007: one copy of the curve per pass
      holdUntil: (s, c) => Math.ceil(3 * c.d + 2 * s.tail + 300)},   // BANK-008: the last Q is repeated far past the end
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
  modules: [{use: 'bankPreview', q: 'q', double: 'double', relative: true, qAtEnd: 'BANK-007', qAtEndWhen: ctx => !(ctx.state.tail > 0), qAtEndHint: 'Set Decay tail above 0 and the page makes CDP follow the Q curve. ',
    handles: [{id: 'lof', name: 'lofrq'}, {id: 'hif', name: 'hifrq'}],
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
    {id: 'BANK-006', text: 'Frequency limits. The usage text gives 0 to sample rate / 3 and the HTML manual 10 Hz to sample rate / 3; the engine accepts 0.1 Hz to the nyquist frequency, and the editor uses the engine limits. hifrq itself is never a band (the series stops below it), and in mode 5 the top band is one step below hifrq. An inverted range is swapped. At most 2000 bands.'},
    {id: 'BANK-007', text: 'Time-varying Q. CDP reads the Q breakpoint file on each of its three passes over the source (input level, output level, then the real pass; see BANK-001) and never rewinds it, so with a plain Q file the real pass starts past the end of the curve and the whole output uses the last Q (a curve from 200 to 5 sounds like a fixed Q of 5). Cause in the CDP8 source: filter_process (filters0.c) resets the sample counters between passes but not dz->brkptr. USERBANK and VARIABLE make one pass and follow a Q curve correctly. MODIFIED EDITOR, solved the CDP way: with Decay tail above 0 the page writes the curve once per pass (at 0, at the source duration, and at 2 × duration + tail, where the real pass starts), so CDP follows the curve in every pass, including the level measurement. With -t0 the second pass runs until the sound dies away, so the real pass start cannot be known: the page then writes the plain curve and the plot shows the single Q CDP uses.'},
    {id: 'BANK-008', text: 'Q breakpoint file runs out. With a Q breakpoint file, BANK can stop with “INTERNAL ERROR: Ran out of Q values: do_qvary_filters()” while writing the tail. CDP extends the Q table to 21 s past the end of the source, and the measuring pass and the real pass both read from that one table (BANK-007), so long sources or long tails use it up. In cdp-wasm 0.7.0 it failed for 12 s with -t0, 2 s with -t9, 16 s with -t1 and 20 s with -t5; the limit is not regular because the tail is written a buffer at a time. The editor solves it the CDP way: the Q file it writes repeats the last Q value at a time far past the end (3 × duration + 2 × tail + 300 s). CDP holds the last value anyway, so the output is unchanged: identical samples in every case that worked before.'}
  ],
  readout: (s, c) => { const m = c.module('bankPreview'), n = m.hz.length; return n ? n + ' band' + (n === 1 ? '' : 's') + ' · ' + CDP.util.fmt(m.hz[0], 3) + ' to ' + CDP.util.fmt(m.hz[n - 1], 3) + ' Hz · Q ' + CDP.util.fmt(m.q, 5) + (m.q !== c.curves.atCursor('q') ? ' for the whole output (BANK-007)' : ' at cursor') : ''; }
});
