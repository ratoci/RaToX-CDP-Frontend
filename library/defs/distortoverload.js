// DISTORT OVERLOAD · definition for cdp-lib
// CDP: distort overload 1 infile outfile clip_level depth
//      distort overload 2 infile outfile gate depth freq
// Ranges from the CDP8 source (cdp2k/tklib1.c; cdp2k/parstruct.c: mode 1 "DD0", mode 2 "DDD") and checked with cdp-wasm 0.7.0.
(function () {
  const D = window.DISTORT_COMMON;
  CDP.process({
    key: 'distortoverload', ...DISTORT_CMD('distort', 'overload'), title: 'DISTORT OVERLOAD', processId: 'cdp.distort.overload',
    paths: D.paths('OVERLOAD', 'distort overload'), manual: 'distortoverload', dataPanel: true, timeline: D.timeline,
    intro: 'Where the signal goes above the clip level it is clipped, and the clipped stretches are filled with noise (mode 1) or a waveform at the given frequency (mode 2), at the given depth.',
    modes: [{label: 'Clipped stretches filled with noise'}, {label: 'Clipped stretches filled with a waveform'}],
    params: [
      {id: 'clip', native: m => m === 2 ? 'gate' : 'clip_level', type: 'curve', desc: 'Clip level', range: [0, 1], rangeText: '0–1', note: 'CDP default 0.01', init: .3},
      {id: 'depth', native: 'depth', type: 'curve', desc: 'Depth of the pattern on clipped stretches', range: [0, 1], rangeText: '0–1', init: .5},
      {id: 'freq', native: 'freq', type: 'curve', desc: 'Frequency of the waveform', unit: 'Hz', range: [.01, (_d, r) => r / 2], rangeText: '0.01 Hz to nyquist', init: 440, view: [20, 4000], modes: [2]}
    ],
    argv: ['clip', 'depth', 'freq'],
    sourceCheck: D.mono,
    notes: [
      {id: 'DISTORT-009', text: 'The manual calls the mode 2 clip level “gate”; it is the same parameter as clip_level in mode 1 (DISTORTER_MULT in the source).'}
    ]
  });
})();
