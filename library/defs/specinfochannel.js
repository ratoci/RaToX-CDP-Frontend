(() => {
  const S = SPECTRAL;
  S.process('SPECINFO', 'specinfochannel', 'specinfo', 'channel', {
    intro: 'Find the analysis channel nearest the supplied frequency.', textResult: true, renderLabel: 'Show channel',
    params: [S.number('frq', 'Frequency', [0, S.nyq], 440, 'Hz', {rangeText: '0 Hz to Nyquist'})], argv: ['@out', 'frq'], outputPath: () => '',
    modules: [{use: 'printedResult', name: 'channel.txt'}, {use: 'textResult', name: 'channel.txt'}]
  });
})();
