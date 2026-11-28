// FILTER VARIBANK2 · definition for cdp-lib
// CDP: filter varibank2 mode infile outfile data Q gain [-ttail] [-d] [-n]
// data: lines of "time pitch1 amp1 pitch2 amp2 …", a line starting with "#", then lines of
// "time partial1 amp1 partial2 amp2 …" (Time-varying filter-bank table with partials). Both sections start at time 0.
// Ranges from the CDP8 source (ap_filter.c: check_seq_and_range_of_filter_data2) and checked with cdp-wasm 0.7.0.
CDP.process({
  key: 'varibank2', ...FILTER_CMD('varibank2'), title: 'VARIBANK2', processId: 'cdp.filter.varibank2',
  plotsBesideTimeline: true, dataPanel: true,
  paths: {cdp: 'Time domain › FILTER › VARIBANK2', soundshaper: 'not yet verified', command: 'filter varibank2'},
  manual: 'varibank2', output: '-f',
  intro: 'A bank of resonant filters whose pitches and levels change over time, each band carrying a set of partials. The partials (multiples of the band pitch, with their own levels) can change over time too.',
  modes: [{label: 'Pitches in Hz'}, {label: 'Pitches as MIDI values'}],
  timeline: {sourceClock: true},
  params: [
    {id: 'q', native: 'Q', type: 'curve', desc: 'Filter Q', range: [.001, 10000], rangeText: '0.001–10000', note: 'one Q for every band; higher = narrower bands', init: 20, view: [1, 200],
      tableRows: (rows, s, c) => window.VARIBANK_Q_ROWS ? window.VARIBANK_Q_ROWS(rows, s, c) : rows,   // VARIBANK-002 applies with -n
      holdUntil: (s, c) => Math.ceil(2 * c.d + 2 * s.tail + 300)},
    {id: 'gain', native: 'gain', type: 'number', desc: 'Overall gain', range: [.001, 10000], rangeText: '0.001–10000', note: 'no effect with -n (VARIBANK-003)', init: 1, common: 'gain'},
    {id: 'tail', native: 'tail', flag: '-t', type: 'number', desc: 'Decay tail', unit: 's', range: [0, 20], note: '0 = until the output falls below −96 dB', init: 1},
    {id: 'double', flag: '-d', type: 'switch', desc: 'Double filtering'},
    {id: 'norm', flag: '-n', type: 'switch', desc: 'Normalise the output to the input peak', note: 'undocumented'}
  ],
  modules: [{use: 'timedBank', file: '/bank.txt', midiModes: [2], q: 'q', gain: 'gain', double: 'double', interp: 'linear', partials: true, firstAtZero: true,
    init: {frames: [{t: 0, b: [{p: 110, a: 1}, {p: 165, a: .7}]}, {t: 2, b: [{p: 98, a: 1}, {p: 196, a: .7}]}], partials: [{t: 0, b: [{p: 1, a: 1}, {p: 2, a: .5}, {p: 3, a: .3}]}, {t: 2, b: [{p: 1, a: 1}, {p: 2.5, a: .5}, {p: 4, a: .3}]}]},
    pitchRange: (ctx, midi) => midi ? [69 + 12 * Math.log2(.1 / 440), 69 + 12 * Math.log2(ctx.rate / 2 / 440)] : [.1, ctx.rate / 2],
    partialRange: ctx => [1, ctx.rate / .2],
    label: 'Filter bands over time (datafile: time, then pitch 0.1 Hz to nyquist or the MIDI equivalent and amplitude per band)',
    expand: (bands, parts) => window.VARIBANK2_EXPAND(bands, parts),
    note: ctx => (ctx.state.norm ? 'With -n CDP scales the output so its peak equals the input peak; the curve shows the shape before that scaling. ' : '')}],
  argv: ['@module:timedBank', 'q', 'gain', 'tail', 'double', 'norm'],
  check: (s, c) => window.VARIBANK_FAULTS ? window.VARIBANK_FAULTS.check2(c) : '',
  notes: [
    {id: 'VARIBANK2-001', text: 'Partials relative to partial 1. CDP builds each band’s filters in place (newfval2(), filters0.c): it multiplies the band by partial 1 and then multiplies that result, not the band, by partials 2, 3 …; the amplitudes likewise. With partial 1 = 1 at amplitude 1 (the usual case) the file means what the manual says. Otherwise partial n sounds at pitch × partial 1 × partial n. Measured with cdp-wasm 0.7.0 (220 Hz, partials 2 and 3: filters at 440 and 1320 Hz). The response plot shows what CDP builds.'},
    {id: 'VARIBANK2-002', text: 'Partials above nyquist. CDP checks each pitch and each partial number on its own, not their product. A filter above the nyquist frequency is unstable and the output grows without limit (peak 1.2e27 for 15000 Hz × partial 2). MODIFIED EDITOR: the fault layer defs/varibank-faults.js blocks such settings.'},
    {id: 'VARIBANK2-003', text: 'Datafile. Both sections must start at time 0 (“FIRST TIME VALUE … MUST BE ZERO”). Between timepoints CDP moves pitches (in Hz), partial numbers and amplitudes linearly, recomputing every 128 samples; the last timepoint is held to the end. The “#” line may carry text after the sign. Partial numbers: 1 to sample rate ÷ 0.2. Amplitudes below 0.001 are raised to 0.001. Pitch: 0.1 Hz to nyquist, or the MIDI equivalent (up to 135.08 at 44.1 kHz, higher than VARIBANK’s 127).'},
    {id: 'VARIBANK2-004', text: 'Documentation. -t (decay tail, 0–20 s, default 1 s) is in the usage text but not the manual; -n (normalise to the input peak, as VARIBANK) is in neither. The manual’s -h flag is rejected (“Unknown variant flag -h”). With -n a Q curve needs Decay tail above 0 (VARIBANK-002) and the gain has no effect (VARIBANK-003).'}
  ],
  readout: (s, c) => { const m = c.module('timedBank'); if (!m) return ''; const n = m.lines[0]?.b.length || 0, p = m.partials[0]?.b.length || 0; return m.lines.length + ' timepoints × ' + n + ' band' + (n === 1 ? '' : 's') + ' × ' + p + ' partial' + (p === 1 ? '' : 's') + ' · Q at cursor ' + CDP.util.fmt(c.curves.atCursor('q'), 5); }
});
