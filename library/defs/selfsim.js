(() => {
  const S = SPECTRAL;
  S.process('BLUR', 'selfsim', 'selfsim', 'selfsim', {
    ...S.result('Selfsim analysis'),
    intro: "Replace each frame with a louder frame of similar spectral content.",
    params: [S.integer('self-similarity-index', 'Number of similar frames', [1, (d, r, c, a) => S.frames(d, r, c, a) - 1], 1,
      'frames', {rangeText: '1 to frame count minus one'})],
    argv: ['self-similarity-index']
  });
})();
