(() => {
  const S = SPECTRAL;
  S.process('SPECINFO', 'getpartials', 'get_partials', 'harmonic', {
    intro: 'Extract the relative levels of a pitched source’s harmonic partials.', textResult: true, outputPath: () => '/out.txt', outPattern: '^out\\.txt$',
    params: [S.number('fundamental', 'Fundamental', [10, S.nyq], 440, 'Hz', {rangeText: '10 Hz to Nyquist'}),
      S.number('threshold', 'Relative threshold', [.000002, 1], .01), S.number('time', 'Analysis time', [0, d => d], d => d / 2, 's',
        {modes: [3, 4], rangeText: '0 s to file length'}), S.toggle('varibank', '-v', 'Format for VARIBANK2')],
    argv: ['fundamental', 'threshold', 'time', 'varibank'],
    modules: [{use: 'textResult', name: 'spectral-report.txt'}],
    firstMode: 3, modes: S.modes('Single frame, Hz', 'Single frame, MIDI', 'Frame at time, Hz', 'Frame at time, MIDI'),
    sourceCheck: (_s, c) => c.mode < 3 && c.source.frames !== 1 ? 'Modes 1 and 2 require a single-frame analysis file.' : ''
  });
})();
