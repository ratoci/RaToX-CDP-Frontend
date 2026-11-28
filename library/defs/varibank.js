// FILTER VARIBANK · definition for cdp-lib
// CDP: filter varibank mode infile outfile data Q gain [-ttail] [-hhcnt] [-rrolloff] [-d] [-o] [-n]
// mode 1: pitches in Hz · mode 2: pitches as MIDI values. data: lines of "time pitch1 amp1 pitch2 amp2 …"
// (Time-varying filter-bank table). Flags must keep this order (CDP: “option flag -t out of order”).
// Ranges from the CDP8 source (tklib1.c, special.c, ap_filter.c, filtcon.h) and checked with cdp-wasm 0.7.0.
CDP.process({
  key: 'varibank', ...FILTER_CMD('varibank'), title: 'VARIBANK', processId: 'cdp.filter.varibank',
  plotsBesideTimeline: true, dataPanel: true,
  paths: {cdp: 'Time domain › FILTER › VARIBANK', soundshaper: 'not yet verified', command: 'filter varibank'},
  manual: 'varibank', output: '-f',
  intro: 'A bank of resonant filters whose pitches and levels change over time. Each line of the datafile is a timepoint that sets every band; between timepoints CDP glides each band to its next value. Each band can add harmonics above it.',
  modes: [{label: 'Pitches in Hz'}, {label: 'Pitches as MIDI values'}],
  timeline: {sourceClock: true},
  params: [
    {id: 'q', native: 'Q', type: 'curve', desc: 'Filter Q', range: [.001, 10000], rangeText: '0.001–10000', note: 'one Q for every band; higher = narrower bands', init: 20, view: [1, 200],
      tableRows: (rows, s, c) => window.VARIBANK_Q_ROWS ? window.VARIBANK_Q_ROWS(rows, s, c) : rows,   // VARIBANK-002: one copy per pass with -n
      holdUntil: (s, c) => Math.ceil(2 * c.d + 2 * s.tail + 300)},   // the last Q is repeated far past the end (as BANK-008)
    {id: 'gain', native: 'gain', type: 'number', desc: 'Overall gain', range: [.001, 10000], rangeText: '0.001–10000', note: 'no effect with -n (VARIBANK-003)', init: 1, common: 'gain'},
    {id: 'tail', native: 'tail', flag: '-t', type: 'number', desc: 'Decay tail', unit: 's', range: [0, 20], note: '0 = until the output falls below −96 dB', init: 1},
    {id: 'hcnt', native: 'hcnt', flag: '-h', type: 'integer', desc: 'Harmonics per band', range: [1, 200], rangeText: '1–200, all below nyquist', init: 1, omitWhen: s => s.hcnt === 1},
    {id: 'rolloff', native: 'rolloff', flag: '-r', type: 'number', desc: 'Level drop from one harmonic to the next', unit: 'dB', range: [-96, 0], rangeText: '−96 to 0 dB', init: -6, omitWhen: s => s.rolloff === -6 || s.hcnt === 1},
    {id: 'double', flag: '-d', type: 'switch', desc: 'Double filtering'},
    {id: 'stop', flag: '-o', type: 'switch', desc: 'Stop on overflow', note: 'undocumented: CDP ends with “Filter overflowed” at the first sample beyond ±1'},
    {id: 'norm', flag: '-n', type: 'switch', desc: 'Normalise the output to the input peak', note: 'undocumented'}
  ],
  modules: [{use: 'timedBank', file: '/bank.txt', midiModes: [2], q: 'q', gain: 'gain', double: 'double', interp: 'geometric',
    label: 'Filter bands over time (datafile: time, then pitch 0.1 Hz to nyquist or −76.24 to 127 MIDI and amplitude per band)',
    expand: (bands, _p, ctx) => { const n = ctx.state.hcnt || 1, r = 10 ** ((ctx.state.rolloff ?? -6) / 20); return bands.flatMap(b => Array.from({length: n}, (_, j) => ({hz: b.p * (j + 1), gain: Math.max(b.a, .001) * r ** j}))); },
    note: ctx => (ctx.state.hcnt > 1 ? ctx.state.hcnt + ' harmonics per band, each ' + CDP.util.fmt(-ctx.state.rolloff, 4) + ' dB below the one before. ' : '') +
      (ctx.state.norm ? 'With -n CDP scales the output so its peak equals the input peak; the curve shows the shape before that scaling. ' : '')}],
  argv: ['@module:timedBank', 'q', 'gain', 'tail', 'hcnt', 'rolloff', 'double', 'stop', 'norm'],
  check: (s, c) => {
    const m = c.module('timedBank'); if (!m || m.problem()) return '';
    const nyq = c.rate / 2, n = s.hcnt || 1;
    for (const [i, f] of m.lines.entries()) for (const [k, b] of f.b.entries()) {
      const hz = (c.mode === 2 ? 440 * 2 ** ((b.p - 69) / 12) : b.p) * n;
      if (hz > nyq) return 'Harmonics per band (-h): harmonic ' + n + ' of band ' + (k + 1) + ' at timepoint ' + (i + 1) + ' lies at ' + CDP.util.fmt(hz, 6) + ' Hz, above the nyquist frequency ' + CDP.util.fmt(nyq, 6) + ' Hz. CDP stops with “Filter Harmonic … beyond filter limit”.';
    }
    return '';
  },
  notes: [
    {id: 'VARIBANK-001', text: 'Documentation. The manual and usage text do not list -o (stop with “Filter overflowed” at the first output sample beyond ±1) or -n (normalise: CDP measures the input peak, runs the filter once to measure the output peak, then runs it again with the gain scaled so the output peak matches the input). Both are accepted by the engine. -t (decay tail, 0–20 s, default 1 s) is in the usage text but not in the manual. The flags must be given in the order -t -h -r -d -o -n.'},
    {id: 'VARIBANK-002', text: 'Q curve with -n. CDP reads the Q breakpoint table on both passes and never rewinds it, so the real pass uses Q values from beyond the end of the source: the output keeps one Q, close to the last value. Measured with cdp-wasm 0.7.0. MODIFIED EDITOR, solved the CDP way: when -n is on and Decay tail is above 0, the page writes the Q curve twice in the Q file (at 0 and at source duration + tail), so the real pass follows the curve (defs/varibank-faults.js). With -t0 the length of the first pass depends on the sound and the curve cannot be placed; set a tail above 0.'},
    {id: 'VARIBANK-003', text: 'Gain with -n. With normalisation the measured output peak already includes the gain, so the gain cancels out (as BANK-001).'},
    {id: 'VARIBANK-004', text: 'Datafile. A first timepoint later than 0 is copied to time 0; the last timepoint is held to the end. Between timepoints CDP moves each pitch and amplitude by a constant ratio per 128-sample block (a straight line in pitch). Amplitudes are not range-checked: values below 0.001, including 0 and negative values, are raised to 0.001 (“set its amplitude to 0.0” to remove a band); dB values (−6dB) are accepted. Comments must be lines of their own. Pitch range: 0.1 Hz to nyquist (mode 1), −76.24 to 127 (mode 2); with -h every harmonic must lie below nyquist.'},
    {id: 'VARIBANK-005', text: 'Overflow. Without -o, each sample beyond ±1 lowers the gain by 0.9999 and is counted (shown in the log); with -o the render stops at the first one.'}
  ],
  readout: (s, c) => { const m = c.module('timedBank'); if (!m) return ''; const n = m.lines[0]?.b.length || 0; return m.lines.length + ' timepoints × ' + n + ' band' + (n === 1 ? '' : 's') + ((s.hcnt || 1) > 1 ? ' × ' + s.hcnt + ' harmonics' : '') + ' · Q at cursor ' + CDP.util.fmt(c.curves.atCursor('q'), 5); }
});
