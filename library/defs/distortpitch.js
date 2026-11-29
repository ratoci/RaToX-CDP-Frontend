// DISTORT PITCH · definition for cdp-lib
// CDP: distort pitch infile outfile octvary [-ccyclelen] [-sskipcycles]
// Ranges from the CDP8 source (cdp2k/tklib1.c; cdp2k/parstruct.c: octvary "D", -c "I", -s "i") and checked with cdp-wasm 0.7.0.
(function () {
  const D = window.DISTORT_COMMON;
  CDP.process({
    key: 'distortpitch', ...DISTORT_CMD('distort', 'pitch'), title: 'DISTORT PITCH', processId: 'cdp.distort.pitch',
    paths: D.paths('PITCH', 'distort pitch'), manual: 'distortpitch', dataPanel: true, timeline: D.timeline,
    intro: 'Each wavecycle is transposed by a random amount within ± octvary octaves. A new target transposition is drawn after a random number of wavecycles (below cyclelen), and the transposition moves towards it.',
    params: [
      {id: 'octvary', native: 'octvary', type: 'curve', desc: 'Largest transposition up or down', unit: 'octaves', range: [.000002, 8], rangeText: 'above 0 to 8 octaves', init: .5, view: [0, 2]},
      D.count('cyclelen', 'cyclelen', 'Most wavecycles between new transpositions', 2, 32767, 64, {flag: '-c', note: 'CDP default 64', view: [2, 256]}),
      D.skip()
    ],
    argv: ['octvary', 'cyclelen', 'skip'],
    sourceCheck: D.mono,
    notes: [
      {id: 'DISTORT-010', text: 'Randomness. CDP seeds its random generator from the clock (initrand48) and has no seed option, so every render differs.'}
    ]
  });
})();
