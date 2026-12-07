(() => {
  const S = SPECTRAL;
  S.process('FOCUS', 'focusexag', 'focus', 'exag', {
    ...S.result('FocusExag analysis'),
    intro: "Change the contrast between spectral peaks and troughs.",
    params: [S.curve('exaggeration', 'Spectral contrast', [0.001, 1000], 2, '', {note: '1 leaves the contour unchanged'})],
    argv: ['exaggeration'],
    notes: [{id: 'FOCUS-001', text: "The usage describes positive and negative values. CDP accepts 0.001–1000 and takes the reciprocal internally. Use the values either side of 1 for the two directions of contrast."}]
  });
})();
