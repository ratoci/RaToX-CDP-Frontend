(() => {
  const S = SPECTRAL, F = FORMANTS;
  const result = S.result('Vocoded analysis');
  S.process('FORMANTS', 'formantsvocode', 'formants', 'vocode', {
    ...result,
    intro: 'Impose the envelope from the second analysis on the first. CDP stops when it reaches the end of either source.',
    params: [...S.formants, ...F.limits(10)],
    argv: ['@out', ...S.formantArgs, ...F.limitArgs],
    modules: [...result.modules, F.roles('Carrier (infile)', 'Envelope source (infile2)')],
    notes: [F.quickNote, {id: 'FORMANTS-004', text: 'CDP accepts reversed cutoff frequencies in VOCODE. When a window is reduced to zero, CDP substitutes the original window.'}]
  });
})();
