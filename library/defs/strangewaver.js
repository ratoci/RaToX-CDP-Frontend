(() => {
  const S = SPECTRAL;
  const minRate = d => 1 / d;
  const maxRate = (d, r, c, a) => 0.5 / S.hop(d, r, c, a);
  S.process('STRANGE', 'strangewaver', 'strange', 'waver', {
    ...S.result('Wavering analysis'),
    intro: 'Oscillate between the source spectrum and a stretched, more inharmonic spectrum.',
    modes: S.modes('Standard stretch', 'Shape the stretch'),
    params: [
      S.curve('vibfrq', 'Oscillation rate', [minRate, maxRate], (d, r, c, a) =>
        Math.min(maxRate(d, r, c, a), Math.max(minRate(d), 8)), 'Hz',
        {rangeText: '1 ÷ analysis duration to half the analysis frame rate', view: [0, 30], group: 'Oscillation'}),
      S.curve('stretch', 'Maximum spectral stretch', [1, (d, r) => S.nyq(d, r) / 10], 1, '×',
        {rangeText: '1 to Nyquist ÷ 10 Hz', view: [1, 8], group: 'Stretch'}),
      S.number('botfrq', 'Stretch above', [5, S.nyq], 5, 'Hz', {rangeText: '5 Hz to Nyquist'}),
      S.number('expon', 'Stretch exponent', [0.02, 50], 1, '', {modes: [2]})
    ],
    argv: ['vibfrq', 'stretch', 'botfrq', 'expon'],
    notes: [{id: 'STRANGE-003', text: 'The manual’s upper examples for vibfrq and stretch depend on the input. CDP derives them from the analysis frame rate and sample rate.'},
      {id: 'STRANGE-004', text: 'At or above the bottom edge of the highest analysis channel, botfrq can leave the engine’s starting channel unset. CDP can modify frequencies below the requested boundary.'}]
  });
})();
