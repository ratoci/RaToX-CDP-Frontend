(() => {
  const S=SPECTRAL;
  SPECTRAL_COMBINE.register('specsphinx','specsphinx',{
    resultLabel:'Combined channel spectrum',
    intro:'Transfer channel amplitudes onto the first spectrum or multiply the two spectra.',
    modes:S.modes('Impose amplitudes','Multiply spectra'),
    params:[
      S.curve('ampbalance','Proportion of amplitudes kept from file 1',[0,1],0,'',{flag:'-a',modes:[1]}),
      S.curve('frqbalance','Proportion of frequencies taken from file 2',[0,1],0,'',{flag:'-f',modes:[1]}),
      S.curve('bias','Original-spectra balance',[-1,1],0,'',{flag:'-b',modes:[2]}),
      S.curve('gain','Output gain',[.01,100],1,'×',{flag:'-g',modes:[2],common:'gain'})
    ],
    argv:['ampbalance','frqbalance','bias','gain'],
    notes:[{id:'COMBINE-001',text:'SPECSPHINX mode 2 uses negative bias to add file 1 and positive bias to add file 2. At ±1 the selected input supplies the amplitudes. The source formula uses a linear mixture, unlike the formula printed by CDP usage.'}]
  },'specsphinx');
})();
