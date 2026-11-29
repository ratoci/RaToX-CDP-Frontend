// DISTORT REPLACE · definition for cdp-lib
// CDP: distort replace infile outfile cyclecnt [-sskipcycles]
// Ranges from the CDP8 source (cdp2k/tklib1.c; cdp2k/parstruct.c: cyclecnt "I", -s "i") and checked with cdp-wasm 0.7.0.
(function () {
  const D = window.DISTORT_COMMON;
  CDP.process({
    key: 'distortreplace', ...DISTORT_CMD('distort', 'replace'), title: 'DISTORT REPLACE', processId: 'cdp.distort.replace',
    paths: D.paths('REPLACE', 'distort replace'), manual: 'distortreplace', dataPanel: true, timeline: D.timeline,
    intro: 'In each group of cyclecnt wavecycles, the loudest wavecycle replaces all the others. The output keeps about the length of the source.',
    params: [
      D.count('cyclecnt', 'cyclecnt', 'Wavecycles per group', 2, 32767, 4),
      D.skip()
    ],
    argv: ['cyclecnt', 'skip'],
    sourceCheck: D.mono
  });
})();
