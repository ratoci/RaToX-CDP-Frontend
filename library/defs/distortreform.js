// DISTORT REFORM · definition for cdp-lib
// CDP: distort reform 1-7 infile outfile
//      distort reform 8   infile outfile exaggeration
// Ranges from the CDP8 source (cdp2k/tklib1.c: DISTORT_POWFAC FLTERR to 40; cdp2k/parstruct.c: mode 8 "D") and checked with cdp-wasm 0.7.0.
(function () {
  const D = window.DISTORT_COMMON;
  CDP.process({
    key: 'distortreform', ...DISTORT_CMD('distort', 'reform'), title: 'DISTORT REFORM', processId: 'cdp.distort.reform',
    paths: D.paths('REFORM', 'distort reform'), manual: 'distortreform', dataPanel: true, timeline: D.timeline,
    intro: 'Each wavecycle is replaced by a simple shape of the same length (modes 1–7), or its contour is raised to a power (mode 8).',
    modes: [{label: 'Fixed-level square wave'}, {label: 'Square wave'}, {label: 'Fixed-level triangular wave'}, {label: 'Triangular wave'},
      {label: 'Inverted half-cycles'}, {label: 'Click stream'}, {label: 'Sinusoid'}, {label: 'Exaggerate the waveform contour'}],
    params: [
      {id: 'exag', native: 'exaggeration', type: 'curve', desc: 'Exaggeration', range: [.000002, 40], rangeText: 'above 0 to 40, < 1 exaggerates, > 1 smooths', note: 'CDP default 2', init: .5, view: [0, 4], modes: [8]}
    ],
    argv: ['exag'],
    sourceCheck: D.mono
  });
})();
