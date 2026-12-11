(() => {
  const S = SPECTRAL;
  const result = S.result('Harmonic analysis');
  S.process('SPEC', 'specbare', 'spec', 'bare', {
    ...result,
    intro: 'Keep channels that contain harmonics of the fundamental. Use REPITCH GETPITCH mode 1 on this analysis to make the binary pitch data.',
    params: [S.toggle('lessBody', '-x', 'Reduce body in the spectrum')],
    modules: [...result.modules, {use: 'specBarePitch'}],
    argv: ['lessBody'],
    notes: [{id: 'SPEC-001', text: 'The manual says -x gives more body. CDP usage and harmonic selection say it gives less body.'}]
  });
})();
