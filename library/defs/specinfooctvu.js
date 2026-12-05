(() => {
  const S = SPECTRAL;
  S.process('SPECINFO', 'specinfooctvu', 'specinfo', 'octvu', {
    intro: 'Measure the relative energy of octave bands over time.', textResult: true, outputPath: () => '/out.txt', outPattern: '^out\\.txt$',
    params: [S.number('time_step', 'Time step', [(d, r, c, a) => Math.round(1000 * S.hop(d, r, c, a)), d => Math.round(1000 * d)],
      (d, r, c, a) => Math.round(1000 * Math.min(d, 16 * S.hop(d, r, c, a))), 'ms', {rangeText: 'one analysis frame to file length, rounded to milliseconds'}),
      S.number('fundamental', 'Octave centre', [(d, r, c, a) => S.width(d, r, c, a) / 2, (_d, r) => r / (2 * Math.SQRT2)],
      null, 'Hz', {flag: '-f', optional: true, rangeText: 'half a channel width to Nyquist ÷ √2', note: 'leave blank for CDP default'})],
    argv: ['time_step', 'fundamental'],
    modules: [{use: 'textResult', name: 'spectral-report.txt'}]
  });
})();
