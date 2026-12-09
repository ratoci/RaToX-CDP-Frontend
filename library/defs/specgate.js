(() => {
  const S = SPECTRAL;
  S.process('SPEC', 'specgate', 'spec', 'gate', {
    ...S.result('Gated analysis'),
    intro: 'Zero channels whose amplitude falls below the threshold.',
    params: [S.curve('threshold', 'Amplitude threshold', [0, 1], 0)],
    argv: ['threshold']
  });
})();
