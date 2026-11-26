// EXTEND LOOP · definition for cdp-lib
// CDP: extend loop 1 infile outfile start len step [-wsplen] [-sscat] [-b]
//      extend loop 2 infile outfile dur start len [-lstep] [-wsplen] [-sscat] [-b]
//      extend loop 3 infile outfile cnt start len [-lstep] [-wsplen] [-sscat] [-b]
CDP.process({
  key: 'loop', program: 'extend', argv0: 'loop', title: 'LOOP',
  processId: 'cdp.extend.loop',
  paths: {cdp: 'Time domain › EXTEND › LOOP', soundshaper: 'Soundfile › EXTEND/SEGMENT › LOOP', command: 'extend loop'},
  manual: 'loop', engine: ['extend'], output: '-f',
  intro: 'Drag the left handle to position the first loop and the right handle to set its length. Step sets the distance between successive loop starts in the source.',
  modes: [{label: 'Advance to source end'}, {label: 'Target duration'}, {label: 'Repeat count'}],
  params: [
    {id: 'length', native: 'dur', type: 'number', desc: 'Target output', unit: 's', range: [.000002, 32767], init: d => d, modes: [2], common: 'duration'},
    {id: 'count', native: 'cnt', type: 'integer', desc: 'Loop count', range: [1, 32767], init: 4, modes: [3]},
    {id: 'start', native: 'start', type: 'number', desc: 'Source start', unit: 's', range: [0, d => d - .03], rangeText: '0 s to source duration − 30 ms', init: 0},
    {id: 'span', native: 'len', type: 'number', desc: 'Loop length', unit: 'ms', range: [(_d, r) => 1000 / r, d => d * 1000 - 30], rangeText: 'one sample frame to source duration − 30 ms', init: d => Math.min(200, d * 350)},
    {id: 'step', native: 'step', flag: m => m === 1 ? '' : '-l', type: 'number', desc: 'Step', unit: 'ms', range: [0, d => d * 1000], rangeText: '0 ms to source duration', init: d => Math.min(100, d * 125)},
    {id: 'scatter', native: 'scat', flag: '-s', type: 'number', desc: 'Step scatter', unit: 'ms', range: [0, d => d * 1000], rangeText: '0 ms to source duration', init: 0},
    {id: 'prefix', flag: '-b', type: 'switch', desc: 'Include source before loop start'},
    {id: 'splice', native: 'splen', flag: '-w', type: 'number', desc: 'Splice', unit: 'ms', range: [1, 5000], init: 15, common: 'splice'}
  ],
  argv: m => [...(m === 2 ? ['length'] : m === 3 ? ['count'] : []), 'start', 'span', 'step', 'splice', 'scatter', 'prefix'],
  // Source interval: two handles on the source waveform.
  markers: [
    {id: 'start', get: s => s.start, set: (s, t, c) => { s.start = Math.max(0, Math.min(t, Math.max(0, c.source.d - s.span / 1000))); }, scale: (s, k) => { s.start *= k; }},
    {id: 'spanEnd', label: 'end', get: s => s.start + s.span / 1000, set: (s, t) => { s.span = Math.max(0, (t - s.start) * 1000); }, scale: (s, k) => { s.span *= k; }}
  ],
  notes: [{id: 'LOOP-001', text: 'Step scatter (-s) uses an unseeded random generator. Two renders with the same settings differ, and EXTEND LOOP has no seed option.'}],
  check: (s, c) => c.mode === 1 && Math.floor(s.step * c.source.rate / 1000) < 1 ? 'Advance mode needs a step of at least one sample frame.'
    : s.span <= 2 * s.splice ? 'Loop length must exceed twice the splice.'
    : s.start + (s.span + s.scatter) / 1000 > c.source.d ? 'The first loop and its scatter must fit inside the source.' : '',
  readout: s => 'First source interval · ' + CDP.util.seconds(s.start) + ' to ' + CDP.util.seconds(s.start + s.span / 1000)
});
