(() => {
  const S = SPECTRAL;
  S.process('BLUR', 'blurchorus', 'blur', 'chorus', {
    ...S.result('BlurChorus analysis'),
    intro: "Randomise the amplitude, frequency or both for each partial.",
    params: [
      S.curve('aspread', 'Amplitude scatter', [1, 1028], 2, '', {modes: [1, 5, 6, 7]}),
      S.curve('fspread', 'Frequency scatter', [1, 4], 1.1, '', {modes: [2, 3, 4, 5, 6, 7]})],
    argv: ['aspread', 'fspread'],
    modes: S.modes('Amplitude', 'Frequency both ways', 'Frequency upward', 'Frequency downward',
      'Amplitude and frequency both ways', 'Amplitude and frequency upward', 'Amplitude and frequency downward')
  });
})();
