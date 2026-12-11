(() => {
  const S = SPECTRAL;
  SPECTRAL_COMBINE.register('combinediff','diff',{
    resultLabel:'Diff analysis',
    intro:'Subtract the second analysis amplitudes from the first.',
    params:[S.curve('crossover','Amount to subtract',[0,1],1,'',{flag:'-c'}),
    S.toggle('negative','-a','Keep negative amplitudes')],argv:['crossover','negative']
  });
})();
