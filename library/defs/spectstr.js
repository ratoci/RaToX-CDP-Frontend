(() => {
  const S = SPECTRAL;
  S.process('STRETCH', 'spectstr', 'spectstr', 'stretch', {
    ...S.result('Spectstr analysis'),
    intro: 'Time-stretch the analysis, with partial decoherence of channels to reduce artefacts when stretching.',
    params: [
      S.curve('timestretch', 'Time stretch', [0.0001, 10000], 2, '×', {note: 'above 1 lengthens, below 1 shortens'}),
      S.number('dratio', 'Proportion of channels to discohere', [0, 1], 0.75, '', {native: 'd-ratio'}),
      S.number('drand', 'Frequency randomisation of discohered channels', [0, 1], 0.5, '', {native: 'd-rand'})],
    argv: ['timestretch', 'dratio', 'drand'],
    notes: [{id: 'SPECTSTR-001', text: 'The usage text the program prints reads “spectstr stretch time infile …”. The program and the manual use “spectstr stretch infile …”, with no “time”. The page sends that form.'}]
  });
})();
