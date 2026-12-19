(() => {
  const S = SPECTRAL;
  S.process('SPECNU', 'specnurand', 'specnu', 'rand', {
    ...S.result('Reordered analysis'),
    intro: 'Shuffle blocks of analysis windows within the given time span.',
    params: [
      S.curve('timescale', 'Local shuffle span', [(...args) => 2 * S.hop(...args), d => d], d => d, 's',
        {flag: '-t', rangeText: 'two analysis windows to source duration'}),
      S.integer('grouping', 'Windows per block', [1, (...args) => Math.floor(S.frames(...args) / 2)], 1, 'windows',
        {flag: '-g', rangeText: '1 to half the source windows'})
    ],
    argv: ['timescale', 'grouping'],
    check(s, ctx) {
      if (!ctx.source) return '';
      const span = SPECNU_PLAIN.extreme(ctx, 'timescale', Math.min);
      return s.grouping * 2 >= Math.max(2, Math.round(span * ctx.source.frameRate)) ?
        'Grouping too large for the minimum timeframe specified.' : '';
    }
  });
})();
