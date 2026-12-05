(() => {
  const S = SPECTRAL;
  S.process('FOCUS', 'focusstep', 'focus', 'step', {
    ...S.result('FocusStep analysis'),
    intro: "Hold the spectrum of each step’s first frame for the duration of the step.",
    params: [S.number('timestep', 'Step time', [(d, r, c, a) => 2 * S.hop(d, r, c, a), d => d],
      d => Math.min(.25, d), 's', {rangeText: 'two analysis frames to file length'})],
    argv: ['timestep']
  });
})();
