(() => {
  const S = SPECTRAL;
  SPECTRAL_COMBINE.register('combinecross','cross',{
    resultLabel:'Cross analysis',
    intro:'Transfer amplitudes from the second analysis to the first, keeping the first file’s frequencies.',
    params:[S.curve('interp','Amount of amplitude replacement',[0,1],1,'',{flag:'-i'})], argv:['interp']
  });
})();
