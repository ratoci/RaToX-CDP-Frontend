// DISTORT REPEAT · definition for cdp-lib
// CDP: distort repeat infile outfile multiplier [-ccyclecnt] [-sskipcycles]
// Ranges from the CDP8 source (cdp2k/tklib1.c; cdp2k/parstruct.c: multiplier "I", -c "I", -s "i") and checked with cdp-wasm 0.7.0.
(function () {
  const D = window.DISTORT_COMMON;
  CDP.process({
    key: 'distortrepeat', ...DISTORT_CMD('distort', 'repeat'), title: 'DISTORT REPEAT', processId: 'cdp.distort.repeat',
    paths: D.paths('REPEAT', 'distort repeat'), manual: 'distortrepeat', dataPanel: true, timeline: D.timeline,
    intro: 'Each group of cyclecnt wavecycles is repeated multiplier times. The output is about multiplier times longer than the source.',
    params: [
      D.count('mult', 'multiplier', 'Repeats of each group', 2, 32767, 2),
      D.count('cyclecnt', 'cyclecnt', 'Wavecycles per group', 1, 32767, 1, {flag: '-c', note: 'CDP default 1'}),
      D.skip()
    ],
    argv: ['mult', 'cyclecnt', 'skip'],
    sourceCheck: D.mono
  });
})();
