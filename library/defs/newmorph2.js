(() => {
  const S=SPECTRAL,M=MORPH_BASIC,{el}=CDP.util;
  // MODULE: peak morph result. Text for the peak-finding mode, analysis for the others.
  CDP.modules.peakMorphResult=ctx=>{
    const analysis=CDP.modules.analysisResult(ctx,{label:()=> 'Morphed analysis',suffix:()=> 'newmorph2'}),
      text=CDP.modules.textResult(ctx,{label:'Peak frequencies (Hz)',name:'newmorph2-peaks.txt'});
    const active=()=>ctx.mode===1 ? text : analysis;
    let a,t;
    return {
      mountResult(holder) {
        a=el('div'); t=el('div'); holder.append(a,t);
        analysis.mountResult(a); text.mountResult(t);
      },
      update() { if(a) { a.hidden=ctx.mode===1; t.hidden=ctx.mode!==1; } },
      rendered:data=>active().rendered(data),hasData:()=>active().hasData(),
      get bytes() { return analysis.bytes; },
      get text() { return text.text; }
    };
  };
  S.process('MORPH','newmorph2','newmorph','newmorph2',{
    ...S.result('Morphed analysis'),resultTitle:'Analysis or peak list',
    intro:'Extract a ranked list of peaks from a target analysis. In modes 2 and 3 load that list and move another analysis toward it.',
    modes:S.modes('Write peak frequencies','Morph to peaks, linear','Morph to peaks, cosinusoidal'),
    params:[
      M.firstTime('startmorph','Start of morph',1,{modes:[2,3]}),
      M.endTime('endmorph','End of morph',{modes:[2,3]}),
      M.exponent('exponent','Interpolation exponent',{modes:[2,3]}),
      S.integer('peakcnt','Spectral peaks used',[1,16],8,'peaks'),
      S.curve('rand','Randomisation of target peaks',[0,1],1,'',{flag:'-r',modes:[2,3]})
    ],
    argv:['@module:peaksfile','startmorph','endmorph','exponent','peakcnt','rand'],
    dataPanel:true,outputPath:mode=>mode===1?'/out.txt':'/out.ana',outPattern:'^out\\.(txt|ana|pvx)$',
    check:(s,c)=>c.mode!==1 && Math.min(c.d,s.endmorph)<=s.startmorph ?
      'CDP: “interpolation starttime is after (or equal to) its endtime.”' : '',
    modules:[{use:'peakMorphResult',key:'textResult'},{
      ...S.textFile('peaksfile','Target peaks (peaksfile, 0 Hz to Nyquist, at most one per analysis bin)','220\n440\n660\n',(text,c)=>{
        const list=text.split(/\r?\n/).flatMap(line=>line.split(';')[0].trim().split(/\s+/).filter(Boolean));
        const values=list.map(v=>/^-?(?:\d+(?:\.\d*)?|\.\d+)$/.test(v)?Number(v):NaN);
        if(!values.length || values.some(v=>!(v>=0 && v<=c.source.rate/2))) return 'CDP: “Invalid peak data.” Enter frequencies from 0 Hz to Nyquist.';
        return values.length>c.source.bins ? 'CDP: “Too many peak frqs.”' : '';
      }),modes:[2,3]
    }],
    notes:[{id:'MORPH-002',text:'NEWMORPH2 modes 2 and 3 truncate the end of interpolation to the input duration if it is later than EOF. Mode 1 writes a plain list of frequencies for those modes.'}]
  });
})();
