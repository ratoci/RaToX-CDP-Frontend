// DISTORT INTERPOLATE · definition for cdp-lib
// CDP: distort interpolate infile outfile multiplier [-sskipcycles]
// Ranges from the CDP8 source (cdp2k/tklib1.c; cdp2k/parstruct.c: multiplier "I", -s "i") and checked with cdp-wasm 0.7.0.
(function () {
  const D = window.DISTORT_COMMON;
  CDP.process({
    key: 'distortinterpolate', ...DISTORT_CMD('distort', 'interpolate'), title: 'DISTORT INTERPOLATE', processId: 'cdp.distort.interpolate',
    paths: D.paths('INTERPOLATE', 'distort interpolate'), manual: 'distortinterpolate', dataPanel: true, timeline: D.timeline,
    intro: 'Each wavecycle is repeated multiplier times, and the repeats change shape gradually from one wavecycle to the next. The output is about multiplier times longer than the source.',
    params: [
      D.count('mult', 'multiplier', 'Repeats of each wavecycle', 2, 32767, 3),
      D.skip()
    ],
    argv: ['mult', 'skip'],
    sourceCheck: D.mono,
    notes: [
      {id: 'DISTORT-008', text: 'Documentation. The usage text says “multiplier and cyclecnt may vary over time”, but INTERPOLATE has no cyclecnt.'}
    ]
  });
})();
