(() => {
  const S = SPECTRAL;
  const result = S.result('Cleaned analysis');
  const roles = ['Main analysis (infile)', 'Noise analysis (nfile)'];
  S.process('SPEC', 'specclean', 'spec', 'clean', {
    ...result,
    intro: 'Remove low-level channels by comparing their levels with a noise analysis. Mode 4 compares a third analysis of the wanted signal against the noise.',
    modes: S.modes('Remove quiet channels to the end', 'Remove channels where quiet',
      'Remove quiet channels above a frequency', 'Compare against good signal'),
    params: [
      S.number('skiptime', 'Preserve the start', [0, (d, r, c, a) => d - S.hop(d, r, c, a)], 0, 's',
        {modes: [1, 2], rangeText: '0 s to the last frame'}),
      S.number('freq', 'Clean above', [5, (d, r, c, a) => S.nyq(d, r) - S.width(d, r, c, a) / 2], 5, 'Hz',
        {modes: [3], rangeText: '5 Hz to Nyquist minus half a channel'}),
      S.number('noisgain', 'Noise reference gain', [1, 40], 2, '×', {flag: '-g', common: 'gain'})
    ],
    modules: [...result.modules, {use: 'labelledSources', analysis: true, roles,
      byMode: {4: {roles: [...roles, 'Good signal analysis (gfile)']}}}],
    argv: ['skiptime', 'freq', 'noisgain'],
    notes: [{id: 'SPEC-003', text: 'CDP requires matching original sample types. For a PCM16 PVOC-EX source, SPEC CUT writes a file marked float, so CDP can refuse it as a noise or good signal reference for the original.'}]
  });
})();
