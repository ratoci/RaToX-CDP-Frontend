// ITERLINE · definition for cdp-lib
// CDP: iterline iterline 1-2 infile outfile tdata outduration delay rand pshift ampcut gain seed [-n]
//      Mode 1 interpolates the transposition line; mode 2 takes the nearest breakpoint.
CDP.process({
  key: 'iterline', program: 'iterline', argv0: 'iterline', title: 'ITERLINE', processId: 'cdp.iterline.iterline',
  paths: {cdp: 'Time domain › EXTEND › ITERLINE', soundshaper: 'Soundfile › EXTEND/SEGMENT › ITERLINE', command: 'iterline iterline'},
  manual: 'iterline', engine: ['iterline'], rollStyle: 'frame-step',
  intro: 'Each iteration reads the transposition at its onset. Mode 1 interpolates. Mode 2 chooses the nearer breakpoint in time. Monophonic roll places changes at the drawn boundaries in either mode.',
  modes: [{label: 'Interpolated transposition'}, {label: 'Nearest breakpoint'}],
  timeline: {native: 'outduration', desc: 'Output duration', unit: 's', range: [0, 32767], rangeText: 'source duration to 32767 s', init: d => Math.min(32767, 2 * d)},
  params: [
    {id: 'gain', native: 'gain', type: 'number', desc: 'Overall gain', range: [0, 1], note: '0 = automatic', init: 0, common: 'gain'},
    {id: 'seed', native: 'seed', type: 'integer', desc: 'Random seed', range: [0, 32767], init: 0, common: 'seed'},
    {id: 'normalise', flag: '-n', type: 'switch', desc: 'Match input peak', note: 'positive seed required'},
    {id: 'pitch', native: 'tdata', type: 'curve', desc: 'Transposition', unit: 'st', range: [-24, 24], init: 0, pitch: 'st', alwaysFile: true, startAsCurve: true, nearestModes: [2]},
    {id: 'spacing', native: 'delay', type: 'curve', desc: 'Iteration delay', unit: 's', range: [.000002, 100], init: d => Math.min(100, Math.max(.000002, d)),
      view: d => [.000002, Math.min(100, Math.max(1, 2 * d))],
      laneCheck: (v, c) => v.some(x => Math.round(x * c.rate) < 1) ? 'Delay must advance by at least one sample frame.' : ''},
    {id: 'scatter', native: 'rand', type: 'curve', desc: 'Delay variation', range: [0, 1], init: 0},
    {id: 'pitchScatter', native: 'pshift', type: 'curve', desc: 'Pitch variation', unit: 'st', range: [0, 12], init: 0},
    {id: 'ampCut', native: 'ampcut', type: 'curve', desc: 'Amplitude reduction', range: [0, 1], init: 0}
  ],
  groups: {musical: {'Transposition and pitch variation': ['pitch', 'pitchScatter'], 'Iteration timing': ['spacing', 'scatter'], 'Level': ['ampCut']}},
  argv: ['pitch', '@duration', 'spacing', 'scatter', 'pitchScatter', 'ampCut', 'gain', 'seed', 'normalise'],
  check: (s, c) => c.duration < c.d ? 'Duration must reach the end of the source.' : s.normalise && !s.seed ? 'Choose a positive seed to use normalisation.' : ''
});
