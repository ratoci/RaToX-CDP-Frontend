(() => {
  const S = SPECTRAL, P = SPECTRAL_PITCH;
  const result = S.result('Analysis with alternate harmonics removed');
  P.process('altharms', {
    ...result,
    intro: 'Remove odd or even harmonics using a pitch track made from this analysis with REPITCH GETPITCH mode 1.',
    modes: S.modes('Remove odd harmonics', 'Remove even harmonics'),
    params: [S.toggle('alt', '-x', 'Alternative spectral reconstruction')],
    argv: ['alt'], modules: [...result.modules, P.pitchInput]
  });
})();
