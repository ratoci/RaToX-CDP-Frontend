// SPECTRUM FIXED · new/spectrum.c:723–743, 788–870, 1388–1452, 1799–1804, 2615–2705.
(() => {
  const S=SPECTRUM_TEXT,{N,I}=S, {el}=CDP.util;
  const formatArgs=s=>['format','/converted.txt','/data.txt',String(s.points),String(S.rate(s))];
  // Worker: converts the drawn spectrum with FORMAT first when that option is on, then makes the analysis file.
  function worker(jobs){jobs.spectrumFixed=async({argv,tables,format},run)=>{
    if(!format)return {outs:await run(argv,{},tables,/^out\.ana$/)};
    const out=(await run(format,{},tables,/^converted\.txt$/))[0];
    const converted=new TextDecoder().decode(out.bytes);
    const outs=await run(argv,{'/converted.txt':out.bytes},tables,/^out\.ana$/);
    return {outs,converted};
  };}
  // MODULE: fixed spectrum job. Sends both steps to the worker and shows the converted text.
  CDP.modules.spectrumFixedJob=ctx=>{
    let result;
    return {
      mountResult(holder){result=el('details',{hidden:true},el('summary',{text:'Converted FORMAT text'}),el('pre',{class:'textresult'}));holder.append(result);},
      renderJob(){const {argv,tables}=ctx.command(),format=ctx.state.graph?formatArgs(ctx.state):null;
        return {message:{custom:'spectrumFixed',argv,tables,inputs:{},format},commandText:(format?'spectrum '+format.join(' ')+'\n':'')+'spectrum '+argv.join(' '),tables};},
      rendered(data){result.hidden=!data.converted;result.lastChild.textContent=data.converted||'';}
    };
  };
  CDP.process({
    key:'spectrumfixed',program:'spectrum',argv0:'fixed',title:'SPECTRUM FIXED',manual:'spectrumfixed',manualLabel:'CDP usage text',engine:['spectrum','pvoc'],
    input:'none',dataPanel:true,paths:{cdp: 'Outside the CDP manuals › MISC › SPECTRUM › FIXED',command:'spectrum fixed'},intro:'Generate a fixed spectral analysis from native FORMAT data or a frequency/amplitude graph. In graph mode the page runs FORMAT first and shows its converted text.',
    outputPath:()=>'/out.ana',outPattern:'^out\\.ana$',textResult:true,resultTitle:'Analysis result',workerCode:worker,
    params:[
      {id:'graph',type:'switch',label:'Input is a plain graph (run spectrum format first)',init:true},S.pointsField,S.rateField,N('dur','Output duration',[.1,3600],10,'s',{common:'duration'}),
      I('harmonics','Harmonics to emphasise',[0,64],0,{flag:'-h',native:'H'}),N('brightness','Relative harmonic brightness',[0,1],0,'',{flag:'-b',native:'B'}),
      N('fraction','Non-peak channels to attenuate',[0,1],0,'',{flag:'-f',native:'F'}),N('random','Maximum attenuation excursion',[.1,1],null,'',{flag:'-r',native:'R',optional:true,rangeText:'0.1–1; blank = native default 0'}),
      N('spread','Frequency spread of peaks',[0,.1],0,'',{flag:'-s',native:'S'}),N('gain','Spectrum gain',[.001,1],1,'',{flag:'-a',native:'A',common:'gain'}),
      {id:'type',type:'choice',label:'Spectrum type (-t T, 0–5)',options:['Fixed brightness','Brightness by width','Random within peak width','Independent harmonic randomisation','Brightness + peak variation','Brightness + independent variation'],args:['-t0','-t1','-t2','-t3','-t4','-t5'],init:0},
      N('maxaspect','Maximum peak aspect',[0,96000],0,'',{flag:'-m',native:'M'}),
      {id:'dove',type:'switch',flag:'-d',desc:'Minimal dovetail'}
    ],
    modules:[S.field(S.graph,'Spectrum data (datafile, graph 0–Nyquist Hz or FORMAT signed frequencies, amplitude ≥0)'),
      {use:'textFile',key:'aspect',file:'/aspect.txt',label:'Peak-width aspect (-w W, 0 = no data; or increasing frequency Hz / aspect pairs 0–96000)',flag:'-w',init:'0',inline:t=>t.trim()==='0'?'0':null,loadFromPanel:true},
      {use:'spectrumFixedJob'},{use:'generatedAnalysis',key:'textResult',label:()=> 'Fixed spectrum',suffix:()=> 'fixed'}],
    argv:['@out','@module:spectrum','points','rate','dur','harmonics','brightness','fraction','random','spread','gain','type','@module:aspect','maxaspect','dove'],
    transformCommand(cmd,c){if(c.state.graph)cmd.argv[2]='/converted.txt';return cmd;},
    check(s,c){const p=S.pointsProblem(s.points);if(p)return p;
      const t=c.module('spectrum').text(),err=S.validate(t,S.rate(s)/2,{signed:!s.graph,increasing:s.graph});if(err)return err;
      if(s.graph&&S.countFormat(t,s.points,S.rate(s))!==s.points/2+1)return 'FORMAT emits too few channels from this graph: supply denser data spanning 0–Nyquist (one crossing per input pair).';
      if(!s.graph&&S.rows(t).length!==s.points/2+1)return 'FIXED requires exactly analysis points ÷ 2 + 1 pairs.';
      const aspect=c.module('aspect').text();if(s.type&&aspect.trim()==='0')return 'Spectrum types 1–5 need peak-width aspect pairs (-w): CDP crashes without them.';if(aspect.trim()!=='0'){const rows=S.rows(aspect);if(rows.some((r,i)=>r.length!==2||!r.every(Number.isFinite)||r[0]<=0||i&&r[0]<=rows[i-1][0]||r[1]<0||r[1]>s.maxaspect))return 'Peak aspect frequencies must increase and aspects must not exceed the maximum.';}
      return '';},
    notes:[
      {id:'SPECTRUM-002',text:'SPECTRUM VARYING is omitted: specvary() returns FINISHED without writing any windows (spectrum.c:2615–2618).'},
      {id:'SPECTRUM-003',text:'FORMAT advances only one channel per incoming pair even if the pair jumps across several channel boundaries (2622–2705); FIXED requires exactly points/2 + 1 pairs (1799–1804). The page checks the expected count and never resamples silently.'},
      {id:'SPECTRUM-006',text:'Types 1–5 without a peak-width file stop with “memory access out of bounds”: read_nearest_value_from_brktable() reads a table that was never loaded (spectrum.c:2788–2797). The page asks for the pairs first.'},
      {id:'SPECTRUM-004',text:'PVOC synthesis can clip; use -a gain to attenuate. The analysis result supports listening and WAV download.'}
    ]
  });
})();
