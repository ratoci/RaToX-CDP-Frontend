(() => {
  const S = SPECTRAL;
  S.process('BLUR', 'blursuppress', 'blur', 'suppress', {
    ...S.result('BlurSuppress analysis'),
    intro: "Remove the strongest partials in each frame.",
    params: [S.curve('N', 'Partials to remove', [1, S.bins], (d, r, c, a) => Math.min(16, S.bins(d, r, c, a)), 'channels', {rangeText: '1 to the analysis channel count', integer: true})],
    argv: ['N']
  });
})();
