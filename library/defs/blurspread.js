(() => {
  const S = SPECTRAL;
  S.process('BLUR', 'blurspread', 'blur', 'spread', {
    ...S.result('BlurSpread analysis'),
    intro: "Spread energy around peaks in the formant envelope.",
    params: [...S.formants,
      S.curve('spread', 'Degree of spreading', [0, 1], 1, '', {flag: '-s'})],
    argv: [...S.formantArgs, 'spread']
  });
})();
