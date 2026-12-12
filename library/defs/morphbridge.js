(() => {
  const S=SPECTRAL,M=MORPH_BASIC;
  M.apply('bridge',{
    intro:'Bridge two overlapping analyses between chosen windows. Set the contribution of the second file at both ends of the bridge.',
    modes:S.modes('Direct interpolation','Follow minimum of both levels','Follow file 1 level','Follow file 2 level',
      'Move from file 1 to file 2 level','Move from file 2 to file 1 level'),
    params:[
      M.firstTime('offset','Entry of file 2',2,{flag:'-a'}),
      S.number('sf2','File 2 frequency at bridge start',[0,1],0,'',{flag:'-b'}),
      S.number('sa2','File 2 amplitude at bridge start',[0,1],0,'',{flag:'-c'}),
      S.number('ef2','File 2 frequency at bridge end',[0,1],1,'',{flag:'-d'}),
      S.number('ea2','File 2 amplitude at bridge end',[0,1],1,'',{flag:'-e'}),
      {id:'customStart',native:'-f start',type:'switch',desc:'Specify the bridge start'},
      {id:'customEnd',native:'-g end',type:'switch',desc:'Specify the bridge end'},
      M.firstTime('start','Bridge start',2,{flag:'-f',activeWhen:s=>s.customStart}),
      S.number('end','Bridge end',[M.twoWindows,d=>d],(d,...a)=>Math.max(M.twoWindows(d,...a),Math.min(d/2,.25)),'s',
        {flag:'-g',rangeText:'two analysis windows to file 1 duration',activeWhen:s=>s.customEnd})
    ],
    argv:['offset','sf2','sa2','ef2','ea2','start','end'],
    check(s,c) {
      const dt=1/c.source.frameRate;
      const end2=s.offset+M.second(c).d;
      const start=s.customStart?s.start:s.offset,end=s.customEnd?s.end:Math.min(c.d,end2);
      if(s.offset>=c.d-dt) return 'CDP: “Offset incompatible with 1st file duration.”';
      if(end-start<dt) return 'CDP: “Starttime and endtime incompatible.”';
      if(s.offset>start) return 'CDP: “time_offset beyond bridge starttime.”';
      if(end>end2) return 'CDP: “bridge endtime beyond end of 2nd file.”';
      return '';
    }
  });
})();
