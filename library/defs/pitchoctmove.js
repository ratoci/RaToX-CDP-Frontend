(() => {
  const S = SPECTRAL, P = SPECTRAL_PITCH;
  const result = S.result('Octave-moved analysis');
  P.process('octmove', {
    ...result,
    intro: 'Transpose by a harmonic ratio while preserving the envelope. Derive the binary pitch track from this analysis with REPITCH GETPITCH mode 1.',
    modes: S.modes('Transpose up', 'Transpose down', 'Transpose down and reinforce bass'),
    params: [
      S.toggle('quick', '-i', 'Quick formant search'),
      S.integer('transposition', 'Transposition ratio', [2, 4096], 2, '×'),
      S.curve('bassboost', 'Bass reinforcement', [0, 50], 0, '×', {modes: [3]})
    ],
    argv: ['quick', 'transposition', 'bassboost'], modules: [...result.modules, P.pitchInput]
  });
})();
