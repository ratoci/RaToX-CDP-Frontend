// FILTER USERBANK · definition for cdp-lib
// CDP: filter userbank mode infile outfile datafile Q gain [-ttail] [-d]
// mode 1: pitches in Hz · mode 2: pitches as MIDI values. datafile: one "pitch level" pair per line (Filter-bank table).
// Ranges from the CDP8 source (tklib1.c, special.c, filtcon.h) and checked with cdp-wasm 0.7.0.
CDP.process({
  key: 'userbank', program: 'filter', argv0: 'userbank', title: 'USERBANK', processId: 'cdp.filter.userbank',
  plotsBesideTimeline: true,
  paths: {cdp: 'Time domain › FILTER › USERBANK', soundshaper: 'not yet verified', command: 'filter userbank'},
  manual: 'userbank', engine: ['filter'], output: '-f',
  intro: 'A bank of fixed resonant filters, one per line of the table. Each band has a centre pitch and a level. Q sets how narrowly each band is tuned and may change over the source.',
  modes: [{label: 'Pitches in Hz'}, {label: 'Pitches as MIDI values'}],
  timeline: {sourceClock: true},
  params: [
    {id: 'q', native: 'Q', type: 'curve', desc: 'Filter Q', range: [.001, 10000], rangeText: '0.001–10000', note: 'higher = narrower bands', init: 20, view: [1, 200]},
    {id: 'gain', native: 'gain', type: 'number', desc: 'Overall gain', range: [.001, 10000], rangeText: '0.001–10000', init: 1, common: 'gain'},
    {id: 'tail', native: 'tail', flag: '-t', type: 'number', desc: 'Decay tail', unit: 's', range: [0, 20], note: '0 = until the output falls below −96 dB', init: 1},
    {id: 'double', flag: '-d', type: 'switch', desc: 'Double filtering'}
  ],
  modules: [{use: 'filterBank', file: '/bank.txt', midiModes: [2], q: 'q', gain: 'gain', double: 'double',
    label: 'Filter bands (datafile: pitch 0.1 Hz to nyquist or −76.23 to 127 MIDI; level 0.001–10000 or −60 to +80 dB)'}],
  argv: ['@module:filterBank', 'q', 'gain', 'tail', 'double'],
  notes: [
    {id: 'USERBANK-001', text: 'Pitch range. The usage text gives 0 Hz to sample rate / 3 and the HTML manual 10 Hz to sample rate / 3. The engine accepts 0.1 Hz to the nyquist frequency (mode 1) and −76.23 to 127 (mode 2); the editor uses the engine limits.'},
    {id: 'USERBANK-002', text: 'Q between breakpoints. CDP moves Q geometrically (by a constant ratio per 128-sample block), not linearly. The curve lane draws straight segments; between two breakpoints far apart in value, the engine’s Q runs below the drawn line.'},
    {id: 'USERBANK-003', text: 'Overflow. When a filtered sample exceeds ±1, CDP multiplies the gain by 0.9999 and counts an overflow (reported in the log). Many overflows lower the level progressively during the render; reduce the gain or the band levels instead.'},
    {id: 'USERBANK-004', text: 'Decay tail. -t is accepted although neither the usage text nor the manual lists it. CDP default 1 s, range 0–20 s. A value above 0 adds exactly that many seconds after the source; 0 does not mean “no tail” but “until the output falls below −96 dB”, checked a buffer at a time.'},
    {id: 'USERBANK-005', text: 'Comments. CDP accepts comment lines that start with ; but not a comment after the values on the same line (“Too many values”). The editor writes comments on lines of their own.'}
  ],
  readout: (s, c) => { const n = c.module('filterBank').rows.filter(r => r.comment === undefined).length; return n + ' band' + (n === 1 ? '' : 's') + ' · Q at cursor ' + CDP.util.fmt(c.curves.atCursor('q'), 5); }
});
