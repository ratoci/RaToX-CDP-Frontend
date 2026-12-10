(() => {
  const S = SPECTRAL;
  const result = S.result('Analysis from pitch and formants');
  S.process('ONEFORM', 'oneformcombine', 'oneform', 'combine', {
    ...result, sourceFile: ONEFORM.pitchSource,
    intro: 'Generate analysis from a binary pitch trace made by REPITCH GETPITCH and a static envelope made by ONEFORM GET.',
    argv: [], modules: [...result.modules, ONEFORM.reference(true)],
    notes: [{id: 'ONEFORM-003', text: 'COMBINE may print “failed to write PEAK data” after generating a readable analysis file. CDP creates the analysis in legacy format from the pitch-file grid.'}]
  });
})();
