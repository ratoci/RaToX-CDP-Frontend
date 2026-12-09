(() => {
  const S = SPECTRAL;
  const result = S.result('Joined analysis');
  S.process('SPEC', 'analjoin', 'analjoin', 'join', {
    ...result,
    intro: 'Join two or more analysis files end to end in the displayed order.',
    modules: [...result.modules, {use: 'labelledSources', analysis: true, min: 2, swap: true,
      roles: ['First analysis (infile1)', 'Second analysis (infile2)'], more: n => 'Analysis ' + n}],
    argv: []
  });
})();
