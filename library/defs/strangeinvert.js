(() => {
  const S = SPECTRAL;
  S.process('STRANGE', 'strangeinvert', 'strange', 'invert', {
    ...S.result('Inverted spectral envelope'),
    intro: 'Invert the spectral envelope by changing the channel amplitudes. Keep the original partial frequencies.',
    modes: S.modes('Normal inversion', 'Follow the source amplitude envelope'),
    argv: []
  });
})();
