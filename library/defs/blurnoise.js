(() => {
  const S = SPECTRAL;
  S.process('BLUR', 'blurnoise', 'blur', 'noise', {
    ...S.result('BlurNoise analysis'),
    intro: "Introduce noise into the analysis spectrum.",
    params: [S.curve('noise', 'Noise amount', [0, 1], 0.5, '')],
    argv: ['noise']
  });
})();
