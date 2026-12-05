(() => {
  const S = SPECTRAL;
  S.process('SPECINFO', 'specinfowindowcnt', 'specinfo', 'windowcnt', {
    intro: 'Count analysis frames.', textResult: true, renderLabel: 'Show frame count',
    params: [], argv: ['@out'], outputPath: () => '',
    modules: [{use: 'printedResult', name: 'frame count.txt'}, {use: 'textResult', name: 'frame count.txt'}]
  });
})();
