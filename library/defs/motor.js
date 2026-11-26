// MOTOR · definition for cdp-lib
// CDP: motor motor 1-9 infile(s) outfile [data] dur freq pulse fratio pratio sym
//      [-ffrand] [-pprand] [-jjitter] [-ttremor] [-yshift] [-eedge] [-bbite] [-vvary] [-sseed] [-a] [-c]
//      Modes 2, 5, 8 read a list of source cuts. Modes 3, 6, 9 read a source bank.
const motorModes = ['Return', 'Forward', 'Forward or backward'].flatMap(dir => ['one source', 'sliced source', 'source bank'].map((src, i) => ({label: dir + ' · ' + src, input: i === 2 ? 'bank' : 'one'})));
const motorCurve = (id, native, flag, desc, unit, init, lo, hi, extra = {}) => ({id, native, flag, type: 'curve', desc, unit, init, range: [lo, hi], ...extra});
CDP.process({
  key: 'motor', program: 'motor', argv0: 'motor', title: 'MOTOR', processId: 'cdp.motor.motor',
  paths: {cdp: 'Time domain › EXTEND › MOTOR', soundshaper: 'Soundfile › EXTEND/SEGMENT › MOTOR', command: 'motor motor'},
  manual: 'motor', engine: ['motor'],
  intro: 'Each outer pulse contains a stream of shorter pulses. The mode selects the source material and the direction of successive reads.',
  modes: motorModes,
  timeline: {init: 20},   // automation span; CDP's output duration is the stopTime curve
  params: [
    {id: 'sym', native: 'sym', type: 'number', desc: 'Outer envelope peak', range: [0, 1], rangeText: '0–1 of active duration', init: .5},
    {id: 'seed', native: 'seed', flag: '-s', type: 'integer', desc: 'Random seed', range: [0, 256], init: 0, common: 'seed'},
    {id: 'fixed', flag: '-a', type: 'switch', desc: 'Fixed source advance', regroup: true},
    {id: 'cycle', flag: '-c', type: 'switch', desc: 'Cycle source order', states: ['permute', 'cycle'], modes: [2, 3, 5, 6, 8, 9]},
    motorCurve('freq', 'freq', '', 'Inner rate', 'Hz', 20, 2, 100, {view: [2, 50]}), motorCurve('pulse', 'pulse', '', 'Outer rate', 'Hz', 1, .1, 10),
    motorCurve('fratio', 'fratio', '', 'Inner active fraction', '', .5, 0, 1), motorCurve('pratio', 'pratio', '', 'Outer active fraction', '', 1, 0, 1),
    motorCurve('frand', 'frand', '-f', 'Inner rate variation', '', 0, 0, 1), motorCurve('prand', 'prand', '-p', 'Outer rate variation', '', 0, 0, 1),
    motorCurve('jitter', 'jitter', '-j', 'Pitch variation', 'st', 0, 0, 3), motorCurve('tremor', 'tremor', '-t', 'Amplitude variation', '', 0, 0, 1),
    motorCurve('shift', 'shift', '-y', 'Peak position variation', '', 0, 0, 1),
    motorCurve('edge', 'edge', '-e', 'Inner decay extension', '×', 0, 0, 20, {rangeText: '0–20 × inner duration'}),
    motorCurve('bite', 'bite', '-b', 'Envelope exponent', '', 3, .1, 10),
    motorCurve('vary', 'vary', '-v', 'Source advance variation', '', 0, 0, 1, {activeWhen: s => !s.fixed}),
    motorCurve('stopTime', 'dur', '', 'Output duration', 's', 20, 1, 7200, {view: [1, 60]})
  ],
  groups: {musical: {'Pulse rates': ['freq', 'pulse', 'frand', 'prand'], 'Active fractions and envelope': ['fratio', 'pratio', 'bite', 'edge', 'shift'], 'Source and amplitude variation': ['jitter', 'tremor', 'vary'], 'Output duration': ['stopTime']}},
  curveCheck: c => !c.highest('fratio') ? 'Inner active fraction must rise above zero.'
    : c.highest('pratio') / c.highest('pulse') <= 2 / c.lowest('freq') ? 'The active outer pulse must fit more than two inner periods. Raise the inner rate or active fraction, or lower the outer rate.' : '',
  modules: [
    {use: 'pulseDiagram', peak: 'sym'},
    {use: 'sourceCuts', modes: [2, 5, 8], file: '/data.txt', gap: .006, label: 'Source cuts (data, seconds, more than 6 ms between boundaries)'}
  ],
  argv: m => [...(m % 3 === 2 ? ['@module:sourceCuts'] : []), 'stopTime', 'freq', 'pulse', 'fratio', 'pratio', 'sym',
    'frand', 'prand', 'jitter', 'tremor', 'shift', 'edge', 'bite', 'vary', 'seed', 'fixed', 'cycle']
});
