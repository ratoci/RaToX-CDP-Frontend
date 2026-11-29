// DISTORT DELETE · definition for cdp-lib
// CDP: distort delete 1-3 infile outfile cyclecnt [-sskipcycles]
// Ranges from the CDP8 source (cdp2k/tklib1.c, cdp2k/parstruct.c: cyclecnt "I", -s "i") and checked with cdp-wasm 0.7.0.
(function () {
  const D = window.DISTORT_COMMON;
  CDP.process({
    key: 'distortdelete', ...DISTORT_CMD('distort', 'delete'), title: 'DISTORT DELETE', processId: 'cdp.distort.delete',
    paths: D.paths('DELETE', 'distort delete'), manual: 'distortdelete', dataPanel: true, timeline: D.timeline,
    intro: 'Shortens the sound by keeping one wavecycle out of every group of cyclecnt wavecycles. The kept wavecycle is the first of the group, the loudest, or (mode 3) every wavecycle except the quietest.',
    modes: [{label: 'Keep the first wavecycle of each group'}, {label: 'Keep the loudest wavecycle of each group'}, {label: 'Delete the quietest wavecycle of each group'}],
    params: [
      D.count('cyclecnt', 'cyclecnt', 'Wavecycles per group', 2, 32767, 2),
      D.skip()
    ],
    argv: ['cyclecnt', 'skip'],
    sourceCheck: D.mono
  });
})();
