(() => {
  const S = SPECTRAL;
  S.process('HILITE', 'hilitetrace', 'hilite', 'trace', {
    ...S.result('HiliteTrace analysis'),
    intro: "Keep the strongest partials across the whole spectrum or within selected bounds.",
    params: [
      S.curve('N', 'Partials to retain', [1, S.bins], (d, r, c, a) => Math.min(16, S.bins(d, r, c, a)), 'channels', {rangeText: '1 to the analysis channel count', integer: true}),
      {...S.bound('lofrq', 'Lowest frequency', 220), modes: [2, 4]},
      {...S.bound('hifrq', 'Highest frequency', 2200), modes: [3, 4]},
      S.toggle('outside', '-r', 'Retain outside channels if needed', {modes: [2, 3, 4]})],
    argv: ['N', 'lofrq', 'hifrq', 'outside'],
    modes: S.modes('Whole spectrum', 'Above a frequency', 'Below a frequency', 'Between two frequencies')
  });
})();
