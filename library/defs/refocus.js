// REFOCUS · science/refocus.c:517–595, 1306–1318.
(() => {
  const F=MISC_FIELDS,N=F.number.bind(F),I=F.integer.bind(F),C=F.curve.bind(F);
  const end=(s,c)=>s.endAuto?Math.min(c.duration,32766):s.end;
  CDP.process({
    key:'refocus',program:'refocus',argv0:'refocus',title:'REFOCUS',manual:'refocus',manualLabel:'CDP usage text',
    engine:['refocus'],input:'none',dataPanel:true,paths:{cdp: 'Outside the CDP manuals › MISC › REFOCUS',command:'refocus refocus'},
    intro:'Generate one envelope per band. The envelopes bring individual members of a sound set into focus in turn; they can be applied before mixing.',
    modes:['Random permutation','Lowest to highest','Highest to lowest','Low–high–low cycle','High–low–high cycle'].map(label=>({label})),
    timeline:{native:'dur',desc:'Duration',unit:'s',range:[0,32767],init:10,commonDuration:true},
    params:[
      I('bandcnt','Envelope count',[2,900],8),C('focratio','Focus level ratio',[1,64],2,'×'),C('tstep','Time between focus changes',[.01,3600],1,'s'),
      C('trand','Time step randomisation',[0,1],0),
      N('offset','Start of changes',[0,32766],0,'s',{flag:'-o'}),
      {id:'endAuto',type:'switch',label:'End follows output duration (-e, capped at 32766 s)',init:true},
      N('end','End of changes',[0,32766],10,'s',{flag:'-e',activeWhen:s=>!s.endAuto}),
      {id:'not',type:'choice',label:'Excluded band (-n not, -1 lowest, 0 none, 1 highest)',options:['None','Lowest','Highest'],args:['-n0','-n-1','-n1'],init:0},
      I('seed','Random seed',[0,256],0,{flag:'-s',common:'seed'})
    ],
    groups:{musical:{'Focus':['focratio'],'Timing':['tstep','trand']}},
    textResult:true,outputPath:()=>'/out',outPattern:'^out[0-9]+\\.txt$',
    argv:['@duration','bandcnt','focratio','tstep','trand','offset','end','not','seed'],
    transformCommand(cmd,c){if(c.state.endAuto)cmd.argv.splice(cmd.argv.findIndex(a=>a.startsWith('-n')),0,'-e'+CDP.util.cdpNumber(end(c.state,c)));return cmd;},
    modules:[{use:'miscTimeFiles',key:'textResult',label:'Band envelopes',plotLabel:'Envelopes by band',stacked:true,groups:c=>Array(c.state.bandcnt).fill(1),axes:[0,1]}],
    check(s,c){if(s.offset>=c.duration)return 'Offset cannot be greater than or equal to the data duration.';
      if(end(s,c)>c.duration)return 'Refocus end cannot be greater than duration of output.';
      if(s.offset>=end(s,c))return 'Refocus offset is beyond start of refocus end.';return '';},
    notes:[{id:'REFOCUS-001',text:'Although usage calls -e optional, the default is 0 and the consistency check then refuses offset >= end (refocus.c:587–589, 1314–1317). The page always passes -e; with End follows output duration it uses the duration, capped at the engine limit of 32766 s.'}]
  });
})();
