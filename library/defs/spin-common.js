(() => {
  const {number,integer,curve,modes,define,sourceSlots}=MCHAN_OWN;
  // plus (Spin+): same processId and controls as the plain page, plus the Turntable view (defs/spin-turntable.js).
  window.SPIN_PAGE = (quad, plus) => {
    const wide=quad?[1,2]:[2,3], centre=quad?[1]:[2], key=quad?'spinquad':'spinstereo', prog=quad?'quad':'stereo';
    define((plus?'spinplus-':'')+key,'spin',prog,(plus?'SPIN+ ':'SPIN ')+prog.toUpperCase(),{
      ...(plus?{processId:'cdp.spin.'+key,manual:key,
        paths:{cdp:'Time domain › MULTICHANNEL › SPIN '+prog.toUpperCase(),commandHTML:'<code>spin</code> <select id="spinProgram" aria-label="SPIN program">'+
          ['stereo','quad'].map(p=>'<option value="'+p+'"'+(p===prog?' selected':'')+'>'+p+'</option>').join('')+'</select>'},
        introSuffix:' Spin+ page: the same command and render as the plain SPIN '+prog.toUpperCase()+' page, with the turntable view.'}:{}),
      intro:'Rotate stereo edges through the spatial image with optional Doppler pitch shift.',
      modes:quad?modes('Wide centre image','Bare centre'):modes('Stereo rotation','Wide centre image','Bare centre'),
      params:[curve('rate','Rotation rate',[-100,100],1,{unit:'cycles/s'}),integer('chns','Output channels',[quad?5:4,16],8,{common:'channels',modes:wide}),
        integer('cntr','Centre channel',[1,16],1,{modes:wide,rangeText:'1 to output channel count (maximum 16)'}),number('dopl','Maximum Doppler shift',[0,12],0,{unit:'semitones'}),
        integer('xbuf','Buffer expansion factor',[1,64],1),number('boost','Front-edge level factor',[0,16],2,{flag:'-b'}),
        number('att','Centre level attenuation',[0,1],0,{flag:'-a'}),number('cmn','Minimum central level',[0,1],0,{flag:'-k',modes:wide}),
        number('cmx','Maximum central level',[0,1],.5,{flag:'-c',modes:centre})],
      argv:['rate','chns','cntr','dopl','xbuf','boost','att','cmn','cmx'],
      modules:[...(quad?[sourceSlots(2,2)]:[]),...(plus?[{use:'spinTurntable',quad}]:[]),{use:'multichannelMonitor'}],
      sourceCheck:(_s,ctx)=>ctx.source.channels===2?'':'CDP: “Input must be stereo.”',
      check:(s,ctx)=>wide.includes(ctx.mode)&&s.cntr>s.chns?'CDP: “Centre channel is not within the range of output channels available.”':
        centre.includes(ctx.mode)&&s.cmn>s.cmx?'CDP: “Minimum level at centre cannot be greater than maximum.”':'',
      notes:[{id:'SPIN-001',text:'science/spin.c accepts -c for the wide-centre mode (quad mode 1 or stereo mode 2). The usage also mentions -e for stereo mode 1, but the parser accepts only -b and -a there.'},
        {id:'SPIN-002',text:'science/spin.c scales the Doppler shift by DOPL / the largest rate value (signed; the fixed value, or the highest breakpoint). So the shift ignores the spin direction: a constant negative rate gives the same pitch motion as the positive one (verified by render), and a curve that goes further negative than positive shifts more than DOPL.'},
        {id:'SPIN-003',text:'Stereo mode 1 (spindopl) runs its loop twice (level scan, then write) and does not reset the front/rear state between the passes, so the written pass may start with front and rear swapped: BOOST then raises the edge passing behind and lowers the one in front. Whether it happens depends on the rate and the length. The other modes reset it. Verified by render (the Spin+ model matches the engine only with the carried-over state).'},
        {id:'SPIN-004',text:'QUAD bare centre (mode 2): sound 2 pans over five speakers; on the two inner ones the boost factor is boost / 2, which lowers the front edge (and raises the rear one) wherever the boost factor is below 2, i.e. near the sides. Verified by render.'},
        {id:'SPIN-005',text:'QUAD, observed with cdp-wasm 0.7.0: with buffer expansion 1, a stretch of the output near the first input-buffer reload (about 0.14 s to 0.3 s for a 2 s sound) has wrong edge levels: an edge reads the other channel. With buffer expansion 2 the stretch moves, with 4 it was gone in a 2 s test. Cause not found in the source; the code that refills sound 2’s right-channel buffer also advances its file position twice.'}]
    });
  };
})();
