(() => {
  const S = SPECTRAL;
  const result = S.result('Fractally transposed analysis');
  S.process('SPECNU', 'fractalspectrum', 'fractal', 'spectrum', {
    ...result,
    intro: 'Transpose the spectrum by a pattern and repeat that pattern inside each subdivision.',
    modules: [...result.modules, {use: 'specnuShape'}],
    params: [
      S.curve('maxfrac', 'Maximum fractalisation', [0, 1000], 4, '', {flag: '-m', integer: true, rangeText: '0–1000, 0 = smallest scale', view: [0, 16]}),
      S.curve('str', 'Pattern time stretch', [1, 2], 1, '×', {flag: '-t'}),
      S.curve('warp', 'Interval warping', [0, 8], 0, '', {flag: '-i'}),
      S.toggle('shrink', '-s', 'Shrink pitch intervals with time scales', {states: ['keep intervals', 'shrink intervals']}),
      S.toggle('transpose', '-n', 'Formant handling', {states: ['retain envelope', 'transpose only']})
    ],
    groups: {musical: {'Fractalisation': ['maxfrac'], 'Pattern': ['str', 'warp']}},
    argv: ['@module:specnuShape', 'maxfrac', 'str', 'warp', 'shrink', 'transpose'],
    notes: [{id: 'SPECNU-004', text: 'standnew/fractal.c takes the duration from the input analysis and shape, with no dur argument for SPECTRUM. The -t range is 1–2 and 1 is neutral.'}]
  });
})();
