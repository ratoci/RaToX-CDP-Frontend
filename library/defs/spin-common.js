(() => {
  const {number,integer,curve,modes,define,sourceSlots}=MCHAN_OWN;
  window.SPIN_PAGE = quad => {
    const wide=quad?[1,2]:[2,3], centre=quad?[1]:[2], key=quad?'spinquad':'spinstereo';
    define(key,'spin',quad?'quad':'stereo',quad?'SPIN QUAD':'SPIN STEREO',{
      intro:'Rotate stereo edges through the spatial image with optional Doppler pitch shift.',
      modes:quad?modes('Wide centre image','Bare centre'):modes('Stereo rotation','Wide centre image','Bare centre'),
      params:[curve('rate','Rotation rate',[-100,100],1,{unit:'cycles/s'}),integer('chns','Output channels',[quad?5:4,16],8,{common:'channels',modes:wide}),
        integer('cntr','Centre channel',[1,16],1,{modes:wide,rangeText:'1 to output channel count (maximum 16)'}),number('dopl','Maximum Doppler shift',[0,12],0,{unit:'semitones'}),
        integer('xbuf','Buffer expansion factor',[1,64],1),number('boost','Front-edge level factor',[0,16],2,{flag:'-b'}),
        number('att','Centre level attenuation',[0,1],0,{flag:'-a'}),number('cmn','Minimum central level',[0,1],0,{flag:'-k',modes:wide}),
        number('cmx','Maximum central level',[0,1],.5,{flag:'-c',modes:centre})],
      argv:['rate','chns','cntr','dopl','xbuf','boost','att','cmn','cmx'],
      modules:[...(quad?[sourceSlots(2,2)]:[]),{use:'multichannelMonitor'}],
      sourceCheck:(_s,ctx)=>ctx.source.channels===2?'':'CDP: “Input must be stereo.”',
      check:(s,ctx)=>wide.includes(ctx.mode)&&s.cntr>s.chns?'CDP: “Centre channel is not within the range of output channels available.”':
        centre.includes(ctx.mode)&&s.cmn>s.cmx?'CDP: “Minimum level at centre cannot be greater than maximum.”':'',
      notes:[{id:'SPIN-001',text:'science/spin.c accepts -c for the wide-centre mode (quad mode 1 or stereo mode 2). The usage also mentions -e for stereo mode 1, but the parser accepts only -b and -a there.'}]
    });
  };
})();
