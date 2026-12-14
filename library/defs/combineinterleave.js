(() => {
  const S = SPECTRAL;
  SPECTRAL_COMBINE.register('combineinterleave','interleave',{
    resultLabel:'Interleave analysis',
    intro:'Alternate groups of analysis windows in source order.',
    more:true,params:[S.integer('leafsize','Windows per group',[1,S.frames],1,'windows',{rangeText:'1 to first input frame count'})],
    argv:['leafsize']
  });
})();
