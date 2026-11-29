// DISTORT TELESCOPE · definition for cdp-lib
// CDP: distort telescope infile outfile cyclecnt [-sskipcycles] [-a]
// Ranges from the CDP8 source (cdp2k/tklib1.c; cdp2k/parstruct.c: cyclecnt "I", -s "i", -a flag) and checked with cdp-wasm 0.7.0.
(function () {
  const D = window.DISTORT_COMMON;
  CDP.process({
    key: 'distorttelescope', ...DISTORT_CMD('distort', 'telescope'), title: 'DISTORT TELESCOPE', processId: 'cdp.distort.telescope',
    paths: D.paths('TELESCOPE', 'distort telescope'), manual: 'distorttelescope', dataPanel: true, timeline: D.timeline,
    intro: 'Each group of cyclecnt wavecycles is superimposed into one wavecycle, as long as the longest of the group (or their average with -a). The output is shorter than the source.',
    params: [
      D.count('cyclecnt', 'cyclecnt', 'Wavecycles per group', 2, 32767, 4),
      D.skip(),
      {id: 'avg', flag: '-a', type: 'switch', desc: 'Telescope to the average wavecycle length', states: ['longest', 'average']}
    ],
    argv: ['cyclecnt', 'skip', 'avg'],
    sourceCheck: D.mono
  });
})();
