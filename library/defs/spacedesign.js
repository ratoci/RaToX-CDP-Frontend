(() => {
  const F=MISC_FIELDS,N=F.number.bind(F),I=F.integer.bind(F),rot=[3];
  const count=c=>c.mode===3&&c.state.filter?3:2;
  // MODULE: space files. Stops when CDP printed an error or wrote fewer files than expected.
  CDP.modules.spaceFiles=(ctx,opts)=>{
    const result=CDP.modules.miscTimeFiles(ctx,opts);
    return {...result, rendered(data){if(/ERROR:/.test([data.stdout,data.stderr].flat().join('\n'))||data.outs.length!==count(ctx))throw Error('SPACEDESIGN did not produce the expected control files.');return result.rendered(data);},get text(){return result.text;}};
  };
  CDP.process({key:'spacedesign',program:'spacedesign',argv0:(_s,m)=>['stom','mtos','rotate'][m-1],title:'SPACEDESIGN',manual:'spacedesign',manualLabel:'CDP usage text',engine:['spacedesign'],input:'none',dataPanel:'editor',paths:{cdp: 'Outside the CDP manuals › MISC › SPACEDESIGN',command:'spacedesign'},intro:'Generate native stereo position, level and optional filter balance control files without rendering audio.',
    modes:[{label:'STOM · stereo to mono'},{label:'MTOS · mono to stereo'},{label:'ROTATE · rotate source'}],textResult:true,outputPath:()=>'/out',outPattern:'^out[1-3]\\.txt$',successCode:1,
    params:[N('start','Start time',[0,9999],1,'s',{native:'starttime'}),N('end','End time',[0,10000],6,'s',{native:'endtime',rangeText:'greater than start time'}),N('pos','Mono image position',[-1,1],0,'',{native:'endpos / startpos'}),N('endpos','Final mono image position',[-1,1],0,'',{modes:rot}),F.curve('width','Width of rotation',[0,1],.9,'',{modes:rot}),I('direction','Rotation direction',[0,1],1,{native:'clokwise',rangeText:'0 anticlockwise, 1 clockwise',modes:rot}),N('linger','Edge linger',[.000001,.999999],.15,'',{modes:rot,rangeText:'greater than 0, less than 1'}),N('depth','Front/rear level ratio',[1,100],1.5,'',{native:'loudnessdepth',rangeText:'1 or greater',modes:rot}),N('lead','Loudness lead',[0,1],.1,'s',{native:'loudnesslead',modes:rot}),N('atten','Attenuation',[.000001,9.999999],1,'',{rangeText:'greater than 0, less than 10',modes:rot}),I('filter','Filter balance file',[0,1],1,{native:'isfilt',rangeText:'0 no, 1 yes',modes:rot}),N('warp','Rear time warp',[1,20],2,'',{modes:rot})],
    modules:[{use:'textFile',key:'edges',file:'/edges.txt',modes:rot,label:'Edge times (edgetimes, increasing seconds after start)',init:'2\n3\n4\n5\n',loadFromPanel:true},{use:'spaceFiles',key:'textResult',plotLabel:'Native control curves',groups:c=>Array.from({length:count(c)},()=>1),duration:c=>Math.max(1,c.state.end),fileRole:(i,_n,c)=>c.mode===3?['Pan position','Gain','Filter balance'][i]:['Left source position','Right source position'][i]}],
    argv:['@out','start','end','pos','endpos','@module:edges','width','direction','linger','depth','lead','atten','filter','warp'],transformCommand(cmd){cmd.argv.splice(1,1);return cmd;},
    check(s,c){if(s.end<=s.start)return 'End time must follow start time.';if(c.mode===3){const e=F.rows(c.module('edges').text()).flat();if(!e.length||e.some((v,i)=>!Number.isFinite(v)||v<=(i?e[i-1]:s.start)))return 'Edge times must increase strictly after start time.';}return '';},
    notes:[{id:'SPACEDESIGN-001',text:'spacedesign.c:263–277 returns 1 for success, 0 for refusal. The worker expects 1; the result also checks the files and ERROR messages.'}]
  });
})();
