// STRANDS · CDP8 dev/science/strands.c:599–719, 1293–1329, 2760–3008.
(() => {
  const F = MISC_FIELDS, N = F.number.bind(F), I = F.integer.bind(F), C = F.curve.bind(F);
  const threads = ctx => ctx.mode === 3 ? F.rows(ctx.module('threads').text()).flat() : Array(ctx.state.bands).fill(ctx.state.threads);
  const pitchModes = [1,3];
  CDP.process({
    key:'strands', program:'strands', argv0:'strands', title:'STRANDS', manual:'strands', manualLabel:'CDP usage text',
    engine:['strands'], input:'none', dataPanel:true, paths:{cdp: 'Outside the CDP manuals › MISC › STRANDS',command:'strands strands'},
    intro:'Generate intertwining pitch threads within bands. Modes 1 and 3 write pitch data and optional distance controls. Mode 2 synthesises the threads for audition.',
    modes:[{label:'Equal threads per band • pitch data'},{label:'Sound audition'},{label:'Individual thread counts • pitch data'}],
    timeline:{native:'dur',desc:'Duration',unit:'s',range:[0,32767],init:10,commonDuration:true},
    params:[
      I('bands','Pitch bands',[1,16],4), I('threads','Threads per band',[2,100],3,{modes:[1,2]}),
      N('tstep','Data time step',[1,500],100,'ms'),N('bot','Lowest pitch',[0,127],36,'MIDI'),N('top','Highest pitch',[0,127],84,'MIDI'),
      C('twist','Cycling rate',[0,10],3,'Hz'),C('rand','Band cycling variation',[0,1],0),C('scat','Thread cycle warp',[0,1],0),
      C('vamp','Band boundary displacement',[0,1],0),C('vmin','Minimum boundary oscillation',[0,4],0,'Hz'),
      C('vmax','Maximum boundary oscillation',[0,4],0,'Hz'),C('turb','Turbulence',[0,2],0,'',{rangeText:'0 none; >0 to 1 within bands; >1 to 2 across bands'}),
      I('seed','Random seed',[0,256],0,{common:'seed'}),
      N('gap','Minimum gap between bands',[0,12],0,'semitones',{flag:'-g'}),N('minband','Minimum band width',[1,24],12,'semitones',{flag:'-m'}),
      {id:'depth',type:'choice',label:'3D motion (-f, -1 bottom band down, 0 off, 1 bottom band up)',options:['Off','Bottom band up at front','Bottom band down at front'],args:['-f0','-f1','-f-1'],init:0},
      {id:'successive',type:'switch',flag:'-s',desc:'Play bands successively',modes:[2]}
    ],
    groups:{musical:{'Twist and turbulence':['twist','rand','scat','turb'],'Band boundary movement':['vamp','vmin','vmax']}},
    modules:[
      {use:'textFile',key:'threads',file:'/threads.txt',label:'Band thread counts (thrdsfile: one integer 2–100 per band)',init:'3\n3\n3\n3\n',modes:[3],loadFromPanel:true},
      {use:'miscTimeFiles',key:'textResult',modes:pitchModes,label:'Native thread data',plotLabel:'Pitch threads • MIDI',groups:threads,
        caption:'One colour per pitch band. Control set 1 follows all pitch files; control set 2 follows set 1.',
        fileRole:(i,n)=>i<n?'pitch':i<2*n?'control set 1':'control set 2'},
      {use:'numberedWavs',modes:[2]}
    ],
    argv:m=>[...(m===3?['@module:threads']:[]),'@duration','bands','threads','tstep','bot','top','twist','rand','scat','vamp','vmin','vmax','turb','seed','gap','minband','depth','successive'],
    textResult:m=>m!==2,outputPath:m=>m===2?'/out.wav':'/out',
    outPattern:m=>m===2?'^out[0-9]+\\.wav$':'^out[0-9]+\\.txt$',
    check(s,c) {
      if (s.bot>=s.top) return 'Bottom pitch must be below top pitch.';
      const counts=threads(c);
      if (c.mode===3&&(counts.length!==s.bands||counts.some(n=>!Number.isInteger(n)||n<2||n>100))) return 'Supply one thread count (2–100) per band.';
      if ((s.top-s.bot-s.gap*(s.bands-1))/s.bands<s.minband) return 'Pitch range of a band is incompatible with minimum bandwidth and gaps.';
      const cmd=c.command(), entries=id => cmd.tables['/'+id+'.txt']?F.rows(cmd.tables['/'+id+'.txt']):[[0,c.curves.valueAt(id,0)]];
      const tw=entries('twist'),tb=entries('turb');
      const times=[0,c.duration,...tw.map(r=>r[0]),...tb.map(r=>r[0])].filter(t=>t>=0&&t<=c.duration).sort((a,b)=>a-b);
      for(let i=1;i<times.length;i++) {
        const a=times[i-1],b=times[i]; if(a===b)continue;
        const mid=(a+b)/2, seg=tw.findIndex(r=>r[0]>mid);
        const nonTwisted=seg<0?tw.at(-1)[1]===0:tw[Math.max(0,seg-1)][1]===0||tw[seg][1]===0;
        const va=c.curves.valueAt('turb',a),vb=c.curves.valueAt('turb',b),point=t=>tb.some(r=>r[0]===t);
        // As in check_turbulence_values(): a turbulence timepoint above zero, or turbulence held across the segment.
        if(nonTwisted&&(va>0&&vb>0||va>0&&point(a)||vb>0&&point(b))) return 'Turbulence cannot exceed zero during laminar flow or transitions.';
      }
      return '';
    },
    notes:[{id:'STRANDS-001',text:'Mode 2 writes out0.wav, not out.wav. Modes 1 and 3 write numbered pitch files; -f adds two sets in order (strands.c:2615–2678).'},
      {id:'STRANDS-002',text:'Two successive zero twist values give laminar flow. A transition to or from zero is not twisted flow; positive turbulence is valid only between nonzero twist values (strands.c:2760–3008).'}]
  });
})();
