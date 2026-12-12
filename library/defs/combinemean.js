(() => {
  const S = SPECTRAL;
  SPECTRAL_COMBINE.register('combinemean','mean',{
    resultLabel:'Mean analysis',
    intro:'Take a mean pitch or frequency from two analyses and choose where the output amplitude comes from.',
    modes:S.modes('Mean amplitude and pitch','Mean amplitude and frequency','File 1 amplitude with mean pitch','File 1 amplitude with mean frequency',
      'File 2 amplitude with mean pitch','File 2 amplitude with mean frequency','Maximum amplitude with mean pitch','Maximum amplitude with mean frequency'),
    params:[
      S.number('lofrq','Low frequency limit',[5,(...a)=>S.nyq(...a)-S.width(...a)/2],5,'Hz',{flag:'-l',rangeText:'5 Hz to Nyquist minus half a bin'}),
      S.number('hifrq','High frequency limit',[(...a)=>5+S.width(...a),S.nyq],S.nyq,'Hz',{flag:'-h',rangeText:'5 Hz plus one bin to Nyquist'}),
      S.integer('chans','Significant channels',[2,S.bins],S.bins,'channels',{flag:'-c',rangeText:'2 to the number of bins'}),
      S.toggle('zero','-z','Zero channels outside the frequency limits')
    ],argv:['lofrq','hifrq','chans','zero']
  });
})();
