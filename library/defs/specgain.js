(() => {
  const S = SPECTRAL;
  S.process('SPEC', 'specgain', 'spec', 'gain', {
    ...S.result('Gain-adjusted analysis'),
    intro: 'Multiply the amplitude in each channel by a fixed or time-varying gain.',
    params: [S.curve('gain', 'Spectral gain', [0, 10000], 1, '×', {common: 'gain', view: [0, 4]})],
    argv: ['gain'],
    notes: [{id: 'SPEC-002', text: 'The manual describes gain as above zero. CDP accepts zero, which silences the spectrum.'}]
  });
})();
