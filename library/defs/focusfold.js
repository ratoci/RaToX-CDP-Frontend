(() => {
  const S = SPECTRAL;
  S.process('FOCUS', 'focusfold', 'focus', 'fold', {
    ...S.result('FocusFold analysis'),
    intro: "Octave-transpose analysis components into the selected range.",
    params: [S.bound('lofrq', 'Lowest frequency', 220),
      S.bound('hifrq', 'Highest frequency', 880), S.toggle('fuller', '-x', 'Fill the spectrum')],
    argv: ['lofrq', 'hifrq', 'fuller']
  });
})();
