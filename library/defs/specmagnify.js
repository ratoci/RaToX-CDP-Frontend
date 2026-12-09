(() => {
  const S = SPECTRAL;
  S.process('SPEC', 'specmagnify', 'spec', 'magnify', {
    ...S.result('Extended analysis frame'),
    intro: 'Repeat the analysis frame at the chosen time for the requested duration.',
    params: [
      S.number('time', 'Frame position', [0, d => d], d => d / 2, 's', {rangeText: '0 s to the analysis duration'}),
      S.number('dur', 'Output duration', [(d, r, c, a) => 2 * S.hop(d, r, c, a), 32767], 2, 's',
        {rangeText: 'two analysis frames to 32767 s', common: 'duration'})
    ],
    argv: ['time', 'dur']
  });
})();
