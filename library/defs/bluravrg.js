(() => {
  const S = SPECTRAL;
  S.process('BLUR', 'bluravrg', 'blur', 'avrg', {
    ...S.result('BlurAvrg analysis'),
    intro: "Average energy across adjacent analysis channels.",
    params: [S.curve('N', 'Adjacent channels', [2, S.bins], (d, r, c, a) => Math.min(13, S.bins(d, r, c, a)), 'channels', {rangeText: '2 to the analysis channel count', integer: true})],
    argv: ['N'],
    notes: [{id: 'BLUR-001', text: "The manual asks for an odd N. The source range starts at 2 and the processing routine rounds the width to its effective odd value. The page sends the entered value."}]
  });
})();
