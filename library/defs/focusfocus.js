(() => {
  const S = SPECTRAL;
  const [low, high, stability] = S.report;
  S.process('FOCUS', 'focusfocus', 'focus', 'focus', {
    ...S.result('FocusFocus analysis'),
    intro: "Concentrate spectral energy around peaks in the formant envelope.",
    params: [...S.formants,
      S.integer('pk', 'Maximum peaks', [1, 16], 16),
      S.curve('bw', 'Bandwidth', [.08333333333333333, (d, r, c, a) => Math.log2(S.nyq(d, r) / (S.width(d, r, c, a) / 2))], 0.333333, 'octaves', {rangeText: '1 semitone to log₂(Nyquist / half a channel width)'}),
      low, high, {...stability, init: null, optional: true, note: 'leave blank to keep peaks without a stability filter'}],
    argv: [...S.formantArgs, 'pk', 'bw', ...S.reportArgs]
  });
})();
