(() => {
  const S = SPECTRAL;
  S.process('SPEC', 'specgrab', 'spec', 'grab', {
    ...S.result('Single analysis frame'),
    intro: 'Extract one analysis frame. A time past the end selects the last frame.',
    params: [S.number('time', 'Frame position', [0, d => d + 1], d => d / 2, 's',
      {rangeText: '0 s to the analysis duration + 1 s'})],
    argv: ['time']
  });
})();
