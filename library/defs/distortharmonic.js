// DISTORT HARMONIC · definition for cdp-lib
// CDP: distort harmonic infile outfile harmonics-file [-ppre_attenuation]
// Ranges from the CDP8 source (cdp2k/tklib1.c; get_harmonic_data in distort/ap_distort.c; -p "d", FLTERR to 200) and checked with cdp-wasm 0.7.0.
(function () {
  const D = window.DISTORT_COMMON;
  CDP.process({
    key: 'distortharmonic', ...DISTORT_CMD('distort', 'harmonic'), title: 'DISTORT HARMONIC', processId: 'cdp.distort.harmonic',
    paths: D.paths('HARMONIC', 'distort harmonic'), manual: 'distortharmonic', dataPanel: true,
    intro: 'For each line of the harmonics file, CDP squeezes each wavecycle to 1 ÷ harmonic of its length, repeats it to fill the wavecycle and adds it at the given amplitude. CDP does not rescale the sum: lower the input gain to avoid overload.',
    params: [
      {id: 'pre', native: 'pre_attenuation', flag: '-p', type: 'number', desc: 'Gain applied to the source first', range: [.000002, 200], rangeText: '0.000002–200', note: 'CDP default 1', init: .5, omitWhen: s => s.pre === 1}
    ],
    modules: [{use: 'textFile', file: '/harmonics.txt', label: 'Harmonics (harmonics-file: harmonic number 2–1024 and amplitude 0.000031–32 per line, source = 1)', init: '2 0.5\n3 0.25\n'}],
    argv: ['@module:textFile', 'pre'],
    sourceCheck: D.mono
  });
})();
