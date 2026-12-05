(() => {
  const S = SPECTRAL;
  S.process('SPECINFO', 'specinfoprint', 'specinfo', 'print', {
    intro: 'Print amplitudes and frequencies for selected analysis frames.', textResult: true, outputPath: () => '/out.txt', outPattern: '^out\\.txt$',
    params: [S.number('time', 'Start time', [0, (d, r, c, a) => d - S.hop(d, r, c, a)], 0, 's', {rangeText: '0 s to the last frame'}),
      S.integer('windowcnt', 'Frames to print', [1, S.frames], 1, 'frames', {flag: '-w', rangeText: '1 to the frame count'})],
    argv: ['time', 'windowcnt'],
    modules: [{use: 'textResult', name: 'spectral-report.txt'}]
  });
})();
