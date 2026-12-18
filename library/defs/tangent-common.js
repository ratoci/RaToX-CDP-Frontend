(() => {
  const {number,integer,curve,toggle,modes,define,sourceSlots,checkMono}=MCHAN_OWN;
  window.TANGENT_PAGE = process => {
    const one=process==='onefile', two=process==='twofiles', list=process==='list', multi=!one&&!two;
    const file='/sources.txt';
    const staged=ctx=>ctx.module('labelledSources')?.list().filter(Boolean).map((_,i)=>'/in'+(i?i+1:'')+'.wav')||['/in.wav'];
    if (list) CDP.modules.tangentListFile = ctx => ({argument(tables) { tables[file] = staged(ctx).join('\n')+'\n'; return file; }});
    define('tangent'+process,'tangent',process,'TANGENT '+process.toUpperCase(),{
      intro:'Generate a CDP multichannel mixfile for motion tangential to an eight-channel array. The mixfile can be downloaded.',
      modes:modes('Angular path','Skewed path'),timeline:{init:d=>Math.max(8,2*d),sectionTitle:'Output automation timeline'},
      textResult:true,resultTitle:'Mixfile result',outputPath:()=>'/out.mmx',outPattern:'^out\\.mmx$',
      params:[number('dur','Output duration',[d=>2*d,32767],d=>Math.max(8,2*d),{unit:'s',rangeText:'twice source duration to 32767 s',common:'duration'}),
        ...(!multi?[integer('steps','Events in path',[2,32767],24)]:[]),number('maxangle','Maximum angle',[90,135],130,{unit:'degrees',modes:[1]}),
        number('skew','Skew',[0,1],.75,{modes:[2]}),number('dec','Event level decay',[0,1],.9),...(two?[number('bal','Second source contribution',[0,1],.9)]:[]),
        integer('foc','Focus channel',[1,8],1,{flag:'-f'}),curve('jitter','Onset scatter',[0,1],0,{flag:'-j'}),number('slow','Acceleration shape',[0,1],.5,{flag:'-s',modes:[1]}),
        toggle('recede','-r','Direction',{states:['approach','recede']}),toggle('left','-l','Side',{states:['right','left']})],
      argv:[...(list?['@module:tangentListFile']:[]),'dur','steps','maxangle','skew','dec','bal','foc','jitter','slow','recede','left'].filter(id=>id!=='steps'||!multi).filter(id=>id!=='bal'||two),
      modules:[...(list?[{use:'tangentListFile'}]:[]),...(two?[sourceSlots(2,1)]:multi?[{...sourceSlots(2,1),more:n=>'Sound '+n+' (infile'+n+', mono)',min:2}]:[]),{use:'textResult',label:'CDP mixfile',name:'tangent-'+process+'.mmx'}],
      sourceCheck:checkMono,
      ...(list?{transformCommand:(cmd,ctx)=>{const index=cmd.argv.indexOf('/out.mmx');if(index<0)return cmd;return {...cmd,argv:[...cmd.argv.slice(0,2),file,...cmd.argv.slice(index).filter(arg=>arg!==file)]};},
        check:(_s,ctx)=>{const paths=ctx.command().tables[file]?.trim().split(/\r?\n/).filter(s=>!s.trim().startsWith(';'))||[];return paths.length<2||paths.some(p=>!staged(ctx).includes(p))?'The soundfile list must contain at least two staged mono WAV paths.':'';}}:{}),
      readout:(_s,ctx)=>'Mixfile aliases: '+(ctx.module('labelledSources')?.list().filter(Boolean)||[ctx.source]).filter(Boolean).map((f,i)=>staged(ctx)[i]+' = '+f.name).join(' · '),
      notes:[{id:'TANGENT-001',text:'new/tangent.c writes a mixfile, as stated in the manual. The usage’s output-file argument refers to that text result. The staged names in the mixfile identify the loaded sounds.'}]
    });
  };
})();
