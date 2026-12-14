(() => {
  const S = SPECTRAL, P = SPECTRAL_PITCH;
  const result = S.result('Analysis with overlaid transpositions');
  P.process('chord', {
    ...result, dataPanel: true,
    intro: 'Overlay transposed copies of the input spectrum, using a native semitone list.',
    params: [...[], ...P.chordBounds],
    argv: [...[], ...P.chordArgs],
    modules: [...result.modules, P.chord()]
  });
})();
