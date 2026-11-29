// DISTORT MULTIPLY · definition for cdp-lib
// CDP: distort multiply infile outfile N [-s]
// Ranges from the CDP8 source (cdp2k/tklib1.c, cdp2k/parstruct.c: N "I", -s flag) and checked with cdp-wasm 0.7.0.
(function () {
  const D = window.DISTORT_COMMON;
  CDP.process({
    key: 'distortmultiply', ...DISTORT_CMD('distort', 'multiply'), title: 'DISTORT MULTIPLY', processId: 'cdp.distort.multiply',
    paths: D.paths('MULTIPLY', 'distort multiply'), manual: 'distortmultiply', dataPanel: true, timeline: D.timeline,
    intro: 'Each wavecycle is squeezed into 1/N of its length and repeated N times, which raises its frequency by N. The output keeps the length of the source.',
    params: [
      D.count('n', 'N', 'Multiplier', 2, 16, 2, {view: [2, 16]}),
      {id: 'smooth', flag: '-s', type: 'switch', desc: 'Smoothing (try it if glitches appear)'}
    ],
    argv: ['n', 'smooth'],
    sourceCheck: D.mono,
    notes: [
      {id: 'DISTORT-003', text: 'Documentation. The usage text says “integer only”; the engine also accepts a breakpoint file for N (parameter type “I”), read at source time and rounded.'}
    ]
  });
})();
