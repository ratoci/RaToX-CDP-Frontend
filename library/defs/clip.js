// CLIP · definition for cdp-lib
// CDP: clip clip 1 infile outfile level      (clip the signal at level)
//      clip clip 2 infile outfile fraction   (clip each half-waveset at fraction of its own peak)
// Ranges from the CDP8 source (dev/standnew/clip.c: one fixed parameter "d", 0 to 1) and checked with cdp-wasm 0.7.0.
(function () {
  const D = window.DISTORT_COMMON;
  CDP.process({
    key: 'clip', ...DISTORT_CMD('clip', 'clip'), title: 'CLIP', processId: 'cdp.clip.clip',
    paths: D.paths('CLIP', 'clip clip'), manual: 'clip',
    intro: 'Mode 1 clips the whole signal at a fixed level. Mode 2 clips each half-waveset at a fraction of its own peak, so quiet and loud passages are flattened alike.',
    modes: [{label: 'Clip the signal at a level'}, {label: 'Clip each half-waveset at a fraction of its peak'}],
    params: [
      {id: 'level', native: 'level', type: 'number', desc: 'Clip level', range: [0, 1], rangeText: '0–1', note: 'CDP default 0.1', init: .3, modes: [1]},
      {id: 'frac', native: 'fraction', type: 'number', desc: 'Fraction of each half-waveset’s peak', range: [0, 1], rangeText: '0–1', note: 'CDP default 0.5', init: .5, modes: [2]}
    ],
    argv: ['level', 'frac'],
    sourceCheck: (s, c) => c.mode === 2 ? window.DISTORT_COMMON.mono(s, c) : '',
    notes: [
      {id: 'DISTORT-013', text: 'Mode 1 accepts mono and stereo files, unlike most DISTORT-family programs; mode 2 needs mono. The usage text gives no parameter names or ranges; both are fixed values from 0 to 1 (clip.c).'}
    ]
  });
})();
