(() => {
  const S = SPECTRAL;
  S.process('SPECINFO', 'specinfofrequency', 'specinfo', 'frequency', {
    intro: 'Read the centre frequency of an analysis channel.', textResult: true, renderLabel: 'Show frequency',
    params: [S.integer('analysis_channel_number', 'Analysis channel', [0, (d, r, c, a) => S.bins(d, r, c, a) - 1], 2, '', {rangeText: '0 to the last analysis channel'})], argv: ['@out', 'analysis_channel_number'], outputPath: () => '',
    modules: [{use: 'printedResult', name: 'frequency.txt'}, {use: 'textResult', name: 'frequency.txt'}]
  });
})();
