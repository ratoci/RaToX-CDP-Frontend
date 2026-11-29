// QUIRK · definition for cdp-lib
// CDP: quirk quirk 1-2 infile outfile powfac
// Ranges from the CDP8 source (dev/standnew/quirk.c: powfac "d", 0.01 to 100) and checked with cdp-wasm 0.7.0.
(function () {
  const D = window.DISTORT_COMMON;
  CDP.process({
    key: 'quirk', ...DISTORT_CMD('quirk', 'quirk'), title: 'QUIRK', processId: 'cdp.quirk.quirk',
    paths: D.paths('QUIRK', 'quirk quirk'), manual: 'quirk',
    intro: 'Each sample value is raised to a power: below 1 the waveform contour is exaggerated, above 1 it is smoothed. Mode 1 scales the power to the peak of each half-waveset, mode 2 to the peak of the whole file.',
    modes: [{label: 'Power over each half-waveset'}, {label: 'Power over the whole signal'}],
    params: [
      {id: 'powfac', native: 'powfac', type: 'number', desc: 'Power factor', range: [.01, 100], rangeText: '0.01–100, < 1 exaggerates, > 1 smooths', note: 'CDP default 1', init: .5}
    ],
    argv: ['powfac'],
    sourceCheck: D.mono
  });
})();
