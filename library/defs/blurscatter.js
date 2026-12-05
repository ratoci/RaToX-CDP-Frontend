(() => {
  const S = SPECTRAL;
  S.process('BLUR', 'blurscatter', 'blur', 'scatter', {
    ...S.result('BlurScatter analysis'),
    intro: "Keep randomly selected groups of spectral channels.",
    params: [
      S.curve('keep', 'Blocks to retain', [1, S.bins], (d, r, c, a) => Math.min(S.bins(d, r, c, a), Math.max(16, Math.floor(S.bins(d, r, c, a) / 4))), 'blocks', {rangeText: '1 to the analysis channel count', integer: true}),
      S.curve('blocksize', 'Block frequency width', [S.width, (d, r) => S.nyq(d, r) / 2], S.width, 'Hz', {rangeText: 'one channel width to half Nyquist', flag: '-b'}),
      S.toggle('vary', '-r', 'Randomise retained block count'), S.toggle('raw', '-n', 'Disable normalisation')],
    argv: ['keep', 'blocksize', 'vary', 'raw']
  });
})();
