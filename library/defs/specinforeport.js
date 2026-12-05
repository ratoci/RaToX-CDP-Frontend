(() => {
  const S = SPECTRAL;
  S.process('SPECINFO', 'specinforeport', 'specinfo', 'report', {
    intro: 'Report peaks in the evolving spectral envelope.', textResult: true, outputPath: () => '/out.txt', outPattern: '^out\\.txt$',
    params: [...S.formants,
      S.integer('pks', 'Maximum peaks', [1, 16], 16), ...S.report],
    argv: [...S.formantArgs, 'pks', ...S.reportArgs],
    modules: [{use: 'textResult', name: 'spectral-report.txt'}],
    modes: S.modes('Time and frequency', 'Time and frequency, loudness order', 'Frequency only', 'Frequency only, loudness order')
  });
})();
