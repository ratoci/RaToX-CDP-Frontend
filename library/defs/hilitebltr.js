(() => {
  const S = SPECTRAL;
  S.process('HILITE', 'hilitebltr', 'hilite', 'bltr', {
    ...S.result('HiliteBltr analysis'),
    intro: "Average analysis frames, then keep the strongest channels in each frame.",
    params: [
      S.curve('blurring', 'Averaging width', [1, S.frames], (d, r, c, a) => Math.min(16, S.frames(d, r, c, a)), 'frames', {rangeText: '1 to the frame count', integer: true}),
      S.curve('tracing', 'Partials to retain', [1, S.bins], (d, r, c, a) => Math.min(16, S.bins(d, r, c, a)), 'channels', {rangeText: '1 to the analysis channel count', integer: true})],
    argv: ['blurring', 'tracing']
  });
})();
