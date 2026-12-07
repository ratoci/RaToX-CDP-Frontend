(() => {
  const S = SPECTRAL;
  S.process('HILITE', 'hilitepluck', 'hilite', 'pluck', {
    ...S.result('HilitePluck analysis'),
    intro: "Boost newly prominent spectral components.",
    params: [S.curve('gain', 'Gain on new components', [0, 1000], 1, '')],
    argv: ['gain']
  });
})();
