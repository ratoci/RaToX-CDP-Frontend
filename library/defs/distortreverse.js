// DISTORT REVERSE · definition for cdp-lib
// CDP: distort reverse infile outfile cyclecnt
// Ranges from the CDP8 source (cdp2k/tklib1.c; cdp2k/parstruct.c: cyclecnt "I") and checked with cdp-wasm 0.7.0.
(function () {
  const D = window.DISTORT_COMMON;
  CDP.process({
    key: 'distortreverse', ...DISTORT_CMD('distort', 'reverse'), title: 'DISTORT REVERSE', processId: 'cdp.distort.reverse',
    paths: D.paths('REVERSE', 'distort reverse'), manual: 'distortreverse', dataPanel: true, timeline: D.timeline,
    intro: 'Each group of cyclecnt wavecycles is played backwards. The groups keep their order, so the output keeps the length of the source.',
    params: [
      D.count('cyclecnt', 'cyclecnt', 'Wavecycles per reversed group', 1, 32767, 4)
    ],
    argv: ['cyclecnt'],
    sourceCheck: D.mono
  });
})();
