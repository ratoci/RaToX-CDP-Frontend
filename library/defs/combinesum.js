(() => {
  const S = SPECTRAL;
  SPECTRAL_COMBINE.register('combinesum','sum',{
    resultLabel:'Sum analysis',
    intro:'Add amplitudes from the second analysis to the first.',
    params:[S.curve('crossover','Amount to add',[0,1],1,'',{flag:'-c'})],argv:['crossover']
  });
})();
