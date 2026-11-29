// ENVNU PEAKCHOP · mode 1 retimes selected peaks, mode 2 writes a time/level envelope file
CDP.process({
  key: 'peakchop', program: 'envnu', argv0: 'peakchop', title: 'PEAKCHOP', processId: 'cdp.envnu.peakchop',
  paths: {cdp: 'Time domain › ENVNU › PEAKCHOP', soundshaper: 'not yet verified', command: 'envnu peakchop'},
  manual: 'peakchop', engine: ['envnu'], dataPanel: true, plotsBesideTimeline: true,
  modes: [{label: 'Extract and retime peaks'}, {label: 'Write a peak envelope'}],
  intro: mode => mode === 1
    ? 'Find peaks in the source envelope and replay the surrounding sound at the requested tempo. Breakpoint times refer to the output.'
    : 'Write a text envelope at the original peak times. Width and rise curves use source seconds. The envelopes need enough space between peaks to fit.',
  timeline: {label: m => m === 1 ? 'Output automation span' : 'Source automation span', init: d => d},
  outputPath: mode => mode === 1 ? '-f/out.wav' : '/out.txt',
  textResult: mode => mode === 2, outPattern: mode => mode === 2 ? '^out\\.txt$' : undefined,
  params: [
    {id: 'window', native: 'wsize', type: 'number', desc: 'Envelope window', unit: 'ms', range: [1, d => Math.min(d, 1) * 1000], rangeText: '1 to source duration, up to 1000 ms', init: d => Math.min(50, d * 500)},
    {id: 'width', native: 'pkwidth', type: 'curve', desc: 'Retained peak width', unit: 'ms', range: [0, 1000], init: 2, group: 'Peak shape'},
    {id: 'rise', native: 'risetime', type: 'curve', desc: 'Rise and fall time', unit: 'ms', range: [1, 200], init: 10, group: 'Peak shape'},
    {id: 'tempo', native: 'tempo', type: 'curve', desc: 'Tempo', unit: 'events/min', range: [20, 3000], init: 120, modes: [1], group: 'Event timing'},
    {id: 'gain', native: 'gain', type: 'curve', desc: 'Output gain', range: [0, 1], init: 1, modes: [1], group: 'Level'},
    {id: 'gate', native: 'gate', flag: '-g', type: 'number', desc: 'Minimum peak level relative to loudest', range: [0, 1], init: 0},
    {id: 'skew', native: 'skew', flag: '-q', type: 'number', desc: 'Shift the retained window relative to the detected peak', range: [0, 1], note: '0 = earlier, 0.5 = unshifted, 1 = later', init: .25},
    {id: 'scatter', native: 'scatter', flag: '-s', type: 'curve', desc: 'Event time scatter', range: [0, 1], init: 0, modes: [1], group: 'Event timing'},
    {id: 'norm', native: 'norm', flag: '-n', type: 'curve', desc: 'Match levels to the loudest peak', range: [0, 1], init: 0, modes: [1], group: 'Level'},
    {id: 'repeat', native: 'repeat', flag: '-r', type: 'curve', integer: true, desc: 'Repetitions per peak', range: [0, 256], init: 0, modes: [1], group: 'Event timing'},
    {id: 'miss', native: 'miss', flag: '-m', type: 'curve', integer: true, desc: 'Peaks skipped after each group', range: [0, 64], init: 0, modes: [1], group: 'Event timing'}
  ],
  modules: [{use: 'textResult', name: 'peak-envelope.txt', label: 'Peak envelope written by CDP', modes: [2]}],
  argv: ['window', 'width', 'rise', 'tempo', 'gain', 'gate', 'skew', 'scatter', 'norm', 'repeat', 'miss'],
  notes: PEAKCHOP_NOTES
});
