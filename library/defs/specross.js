(() => {
  const S=SPECTRAL;
  SPECTRAL_COMBINE.register('specross','partials',{
    resultLabel:'Interpolated partials',
    intro:'Track the pitch of both sources and interpolate corresponding partials, with separate pitch-detection and interpolation controls.',
    roles:['Destination pitch and partials (analfile1)','Starting partials (analfile2)'],
    params:[
      S.number('tuning','Harmonic tolerance',[0,6],1,'semitones'),
      S.integer('minwin','Consecutive pitched windows',[0,S.frames],2,'windows',{rangeText:'0 to the shorter frame count'}),
      S.number('signois','Signal-to-noise threshold',[0,1000],80,'dB'),
      S.integer('harmcnt','Harmonics needed to confirm pitch',[1,8],5,'partials'),
      S.number('lo','Lowest accepted pitch',[10,(_d,r)=>r/16],10,'Hz',{rangeText:'10 Hz to Nyquist ÷ 8'}),
      S.number('hi','Highest accepted pitch',[10,(_d,r)=>r/16],(_d,r)=>r/16,'Hz',{rangeText:'10 Hz to Nyquist ÷ 8'}),
      S.number('thresh','Partial amplitude threshold',[0,1],.02),
      S.number('level','Output level',[0,1],1,'×',{common:'gain'}),
      S.curve('interp','Interpolation toward source 1',[0,1],1),
      S.toggle('retain','-a','Retain the loudness contour of source 2'),
      S.toggle('extend','-p','Extend the first stable pitch to the start')
    ],
    argv:['tuning','minwin','signois','harmcnt','lo','hi','thresh','level','interp','retain','extend'],
    check(s,c) {
      if(s.hi<=s.lo) return 'CDP: “Impossible pitch range specified.”';
      const secondary=c.module('labelledSources').list()[1];
      if(secondary && s.minwin>secondary.frames) return 'CDP: minwin must be at most the shorter input frame count.';
      return '';
    }
  },'specross');
})();
