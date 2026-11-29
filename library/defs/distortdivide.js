// DISTORT DIVIDE · definition for cdp-lib
// CDP: distort divide infile outfile N [-i]
// Ranges from the CDP8 source (cdp2k/tklib1.c, cdp2k/parstruct.c: N "I", -i flag) and checked with cdp-wasm 0.7.0.
(function () {
  const D = window.DISTORT_COMMON;
  CDP.process({
    key: 'distortdivide', ...DISTORT_CMD('distort', 'divide'), title: 'DISTORT DIVIDE', processId: 'cdp.distort.divide',
    paths: D.paths('DIVIDE', 'distort divide'), manual: 'distortdivide', dataPanel: true, timeline: D.timeline,
    intro: 'Each wavecycle is stretched to N times its length, which lowers its frequency by N. Wavecycles are dropped so that the output keeps the length of the source.',
    params: [
      D.count('n', 'N', 'Divider', 2, 16, 2, {view: [2, 16]}),
      {id: 'interp', flag: '-i', type: 'switch', desc: 'Interpolate the waveform (slower, cleaner)'}
    ],
    argv: ['n', 'interp'],
    sourceCheck: D.mono,
    notes: [
      {id: 'DISTORT-002', text: 'Documentation. The usage text says “integer only”; the engine also accepts a breakpoint file for N (parameter type “I”), read at source time and rounded.'}
    ]
  });
})();
