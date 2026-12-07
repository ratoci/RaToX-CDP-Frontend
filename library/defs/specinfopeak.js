(() => {
  const S = SPECTRAL;
  S.process('SPECINFO', 'specinfopeak', 'specinfo', 'peak', {
    intro: 'Locate the most energetic frequency band over successive windows.', textResult: true, outputPath: () => '/out.txt', outPattern: '^out\\.txt$',
    params: [S.number('cutoff_frq', 'Minimum frequency', [10, (d, r, c, a) => S.nyq(d, r) - S.width(d, r, c, a) / 2],
      10, 'Hz', {flag: '-c', rangeText: '10 Hz to Nyquist minus half a channel width'}),
      S.number('timewindow', 'Time averaging', [S.hop, d => d], d => Math.min(d, .1), 's',
        {flag: '-t', rangeText: 'one analysis frame to file length'}),
      S.number('frqwindow', 'Frequency averaging', [.2, (_d, r) => 12 * Math.log2(r / 20)], 6, 'semitones',
        {flag: '-f', rangeText: '0.2 semitones to 12 × log₂(Nyquist / 10 Hz)'}),
      S.toggle('hearing', '-h', 'Weight for hearing sensitivity')],
    argv: ['cutoff_frq', 'timewindow', 'frqwindow', 'hearing'],
    modules: [{use: 'textResult', name: 'spectral-report.txt'}]
  });
})();
