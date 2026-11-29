// DISTORT REPEAT2 · definition for cdp-lib
// CDP: distort repeat2 infile outfile multiplier [-ccyclecnt] [-sskipcycles]
// Ranges from the CDP8 source (cdp2k/tklib1.c; cdp2k/parstruct.c: multiplier "I", -c "I", -s "i") and checked with cdp-wasm 0.7.0.
(function () {
  const D = window.DISTORT_COMMON;
  CDP.process({
    key: 'distortrepeat2', ...DISTORT_CMD('distort', 'repeat2'), title: 'DISTORT REPEAT2', processId: 'cdp.distort.repeat2',
    paths: D.paths('REPEAT2', 'distort repeat2'), manual: 'distortrepeat2', dataPanel: true, timeline: D.timeline,
    intro: 'Each group of cyclecnt wavecycles is repeated multiplier times, and the following groups are skipped so that the output keeps the length of the source.',
    params: [
      D.count('mult', 'multiplier', 'Repeats of each group', 2, 32767, 2),
      D.count('cyclecnt', 'cyclecnt', 'Wavecycles per group', 1, 32767, 1, {flag: '-c', note: 'CDP default 1'}),
      D.skip()
    ],
    argv: ['mult', 'cyclecnt', 'skip'],
    sourceCheck: D.mono
  });
})();
