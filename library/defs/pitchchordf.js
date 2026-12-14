(() => {
  const S = SPECTRAL, P = SPECTRAL_PITCH;
  const result = S.result('Analysis with overlaid transpositions');
  P.process('chordf', {
    ...result, dataPanel: true,
    intro: 'Overlay transposed copies of the input spectrum while retaining its spectral envelope.',
    params: [...S.formants, ...P.chordBounds],
    argv: [...S.formantArgs, ...P.chordArgs],
    modules: [...result.modules, P.chord()]
  });
})();
