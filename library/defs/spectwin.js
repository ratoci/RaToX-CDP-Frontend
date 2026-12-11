(() => {
  const S=SPECTRAL;
  SPECTRAL_COMBINE.register('spectwin','spectwin',{
    resultLabel:'Combined spectral envelopes',
    intro:'Interpolate frequency and envelope information from two analyses. Select whether CDP measures each file’s formant or total envelope.',
    modes:S.modes('Formant and formant','Formant and total','Total and formant','Total and total'),
    params:[
      S.curve('envint','Envelope contribution from file 2',[0,1],1,'',{flag:'-e'}),
      S.curve('frqint','Frequency contribution from file 2',[0,1],1,'',{flag:'-f'}),
      S.integer('dupl','Higher-pitched copies',[0,8],0,'',{flag:'-d'}),
      S.number('step','Step between copies',[0,48],0,'semitones',{flag:'-s'}),
      S.number('dec','Level multiplier per copy',[0,1],1,'×',{flag:'-r'})
    ],
    argv:['envint','frqint','dupl','step','dec'],
    check:s=>s.dupl*s.step>192 ? 'CDP: “Transposition of '+s.dupl+' * '+s.step+' semitones ( = '+s.dupl*s.step/12+' octaves) too great.” The highest copy must stay within 192 semitones.' : '',
    notes:[{id:'COMBINE-003',text:'SPECTWIN writes legacy .ana even when given a .pvx output name. The download uses the container CDP wrote.'}]
  },'spectwin');
})();
