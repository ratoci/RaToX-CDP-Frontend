(() => {
  const S = SPECTRAL;
  S.process('BLUR', 'caltrain', 'caltrain', 'caltrain', {
    ...S.result('Caltrain analysis'),
    intro: "Time-average high frequencies and optionally remove low frequencies.",
    params: [
      S.number('blurfact', 'Averaging time', [S.hop, d => d], d => Math.min(1, d), 's', {rangeText: 'one analysis frame to file length'}),
      S.number('blurabov', 'Blur above', [0, S.nyq], 440, 'Hz', {rangeText: '0 Hz to Nyquist'}),
      S.number('locut', 'Low cut', [0, S.nyq], 0, 'Hz', {flag: '-l', rangeText: '0 Hz to Nyquist'})],
    argv: ['blurfact', 'blurabov', 'locut']
  });
})();
