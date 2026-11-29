// DISTORT FRACTAL · definition for cdp-lib
// CDP: distort fractal infile outfile scaling loudness [-ppre_attenuation]
// Ranges from the CDP8 source (cdp2k/tklib1.c; cdp2k/parstruct.c: scaling "I", loudness "D", -p "d") and checked with cdp-wasm 0.7.0.
// Not FRACTAL WAVE (Fractal.html), which is a separate program.
(function () {
  const D = window.DISTORT_COMMON;
  CDP.process({
    key: 'distortfractal', ...DISTORT_CMD('distort', 'fractal'), title: 'DISTORT FRACTAL', processId: 'cdp.distort.fractal',
    paths: D.paths('FRACTAL', 'distort fractal'), manual: 'distortfractal', dataPanel: true, timeline: D.timeline,
    intro: 'A copy of each wavecycle, shrunk to 1 ÷ scaling of its length and repeated to fill it, is added to the wavecycle at the given loudness. The result is a brighter, rougher version of the source.',
    params: [
      D.count('scaling', 'scaling', 'Scale division', 2, 32767, 4, {range: [2, (_d, r) => Math.floor(r / 2)], rangeText: '2 to sample rate ÷ 2', view: [2, 32]}),
      {id: 'loudness', native: 'loudness', type: 'curve', desc: 'Loudness of the scaled copy', range: [1 / 32767, 32767], rangeText: '1/32767 to 32767, source = 1', init: .5, view: [0, 2]},
      {id: 'pre', native: 'pre_attenuation', flag: '-p', type: 'number', desc: 'Gain applied to the source first', range: [1 / 32767, 32767], rangeText: '1/32767 to 32767', note: 'CDP default 1', init: 1, omitWhen: s => s.pre === 1}
    ],
    argv: ['scaling', 'loudness', 'pre'],
    sourceCheck: D.mono,
    notes: [
      {id: 'DISTORT-006', text: 'Documentation. The usage text gives the scaling range as 2 to 0.50 × srate; the engine range is 2 to 0.5 s × sample rate (MAXWAVELEN × sr), the same number. The page uses sample rate ÷ 2. This process is DISTORT FRACTAL; FRACTAL WAVE has its own page.'}
    ]
  });
})();
