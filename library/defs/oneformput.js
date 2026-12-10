(() => {
  const S = SPECTRAL;
  const result = S.result('Analysis with a fixed formant envelope');
  S.process('ONEFORM', 'oneformput', 'oneform', 'put', {
    ...result,
    intro: 'Apply the same envelope to every analysis window. Use ONEFORM GET to make the single-moment formant file.',
    modes: S.modes('Impose the envelope', 'Replace the envelope'),
    params: [
      S.toggle('quick', '-i', 'Quick formant search'),
      S.number('lolim', 'Low frequency limit', [10, S.nyq], 10, 'Hz', {flag: '-l', rangeText: '10 Hz to Nyquist'}),
      S.number('hilim', 'High frequency limit', [10, S.nyq], S.nyq, 'Hz', {flag: '-h', rangeText: '10 Hz to Nyquist'}),
      S.number('gain', 'Output gain', [0.000002, 40], 1, '×', {flag: '-g', common: 'gain'})
    ],
    argv: ['quick', 'lolim', 'hilim', 'gain'],
    modules: [...result.modules, ONEFORM.reference()],
    notes: [{id: 'ONEFORM-002', text: 'PUT accepts undocumented -i before -l, -h and -g. It affects envelope extraction in mode 2. CDP accepts reversed cutoff values and applies both cutoffs as entered.'}]
  });
})();
