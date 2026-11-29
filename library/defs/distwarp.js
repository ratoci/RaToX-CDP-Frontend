// DISTWARP · definition for cdp-lib
// CDP: distwarp distwarp 1 infile outfile warp
//      distwarp distwarp 2 infile outfile warp wavesetcnt
// From the CDP8 source (dev/standnew/distwarp.c: mode 1 "D0", mode 2 "DI"; warp 0.0001–0.1, wavesetcnt 1–32767). CDP8 does not build
// DISTWARP (its build line is commented out, “OUT?”), so the page runs an engine compiled for this project (tools/build-engines.md).
(function () {
  const D = window.DISTORT_COMMON;
  CDP.process({
    key: 'distwarp', ...DISTORT_CMD('distwarp', 'distwarp'), title: 'DISTWARP', processId: 'cdp.distwarp.distwarp',
    paths: D.paths('DISTWARP', 'distwarp distwarp'), manual: 'distwarp', dataPanel: true, timeline: D.timeline,
    intro: 'A value that grows by warp at every sample (mode 1) or after every wavesetcnt wavesets (mode 2) is added to each sample, and the sum is folded back into the range −1 to 1. The result follows the loudness envelope of the source.',
    modes: [{label: 'Warp increases sample by sample'}, {label: 'Warp increases waveset by waveset'}],
    params: [
      {id: 'warp', native: 'warp', type: 'curve', desc: 'Warp increment', range: [.0001, .1], rangeText: '0.0001–0.1', note: 'CDP default 0.001', init: .001, view: [0, .01]},
      D.count('wcnt', 'wavesetcnt', 'Wavesets between increments', 1, 32767, 1, {modes: [2]})
    ],
    argv: ['warp', 'wcnt'],
    sourceCheck: (s, c) => c.mode === 2 ? D.mono(s, c) : c.source && c.source.channels > 2 ? 'Mode 1 works on mono or stereo files.' : '',
    notes: [
      {id: 'DISTORT-020', text: 'Build. CDP8 has the source (dev/standnew/distwarp.c) but its build line is commented out (“OUT?”), and Release 8 does not install it; cdp-wasm 0.7.0 does not have it either. This page runs distwarp.wasm, compiled from that source (CDP8 commit 28bc42c) for this project.'},
      {id: 'DISTORT-021', text: 'Documentation. The usage text lists a GAIN parameter (“Maximum loudness of output”) that the program does not take: the output level follows the source envelope, measured in 20 ms windows. Mode 1 accepts mono or stereo; mode 2 needs mono. In mode 1 the warp curve is read at every sample, in mode 2 each time the warp increases.'}
    ]
  });
})();
