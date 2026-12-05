(() => {
  const S = SPECTRAL;
  S.process('SPECINFO', 'peakextract', 'peak', 'extract', {
    intro: 'Extract spectral peaks or group peaks into pitch streams.', textResult: true, outputPath: () => '/out.txt', outPattern: '^out\\.txt$',
    params: [S.number('winsiz', 'Search width', [1, 96], 12, 'semitones'),
      S.number('peak', 'Multiple above median', [1, 1000], 1.5),
      S.number('floor', 'Relative minimum amplitude', [.0001, 1], .001),
      S.number('lo', 'Lowest peak', [S.width, S.nyq], S.width, 'Hz', {rangeText: 'one channel width to Nyquist'}),
      S.number('hi', 'Highest peak', [S.width, S.nyq], S.nyq, 'Hz', {rangeText: 'one channel width to Nyquist'}),
      S.number('tune', 'Harmonic tolerance', [0, 6], 0, 'semitones', {flag: '-h', note: '0 retains harmonics'}),
      S.toggle('omitamp', '-a', 'Omit amplitude'), S.toggle('midi', '-m', 'Write fractional MIDI'),
      S.toggle('quartertone', '-q', 'Quantise to quarter tones'), S.toggle('gaps', '-z', 'Mark peak-free segments'),
      S.toggle('varibank', '-f', 'Format for VARIBANK', {modes: [2, 3, 4], note: 'overrides -z'})],
    argv: ['winsiz', 'peak', 'floor', 'lo', 'hi', 'tune', 'omitamp', 'midi', 'quartertone', 'gaps', 'varibank'],
    modules: [{use: 'textResult', name: 'spectral-peaks.txt'}],
    modes: S.modes('Peaks per frame', 'Maximum number of pitch streams', 'Prominent pitch streams', 'Average pitch and level'),
    check: s => s.hi < s.lo ? 'Highest peak must be at or above lowest peak.' : ''
  });
})();
