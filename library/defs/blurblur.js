(() => {
  const S = SPECTRAL;
  S.process('BLUR', 'blurblur', 'blur', 'blur', {
    ...S.result('BlurBlur analysis'),
    intro: "Average the spectrum across successive analysis frames.",
    params: [S.curve('blurring', 'Averaging width', [1, S.frames], (d, r, c, a) => Math.min(16, S.frames(d, r, c, a)), 'frames', {rangeText: '1 to the frame count', integer: true})],
    argv: ['blurring']
  });
})();
