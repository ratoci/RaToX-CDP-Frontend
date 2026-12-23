(() => {
  const S=SPECTRAL,M=MORPH_BASIC,{el}=CDP.util;
  const timed=[1,2,3,4,5,6];
  // MODULE: morph set. A menu over the analysis files when CDP writes more than one step.
  CDP.modules.morphAnalysisSet=ctx=>{
    let outputs=[],select,choices;
    const result=CDP.modules.analysisResult(ctx,{label:()=> 'Morphed analysis',
      suffix:()=> 'newmorph'+(outputs.length>1 ? '-'+(select.selectedIndex+1) : '')});
    const show=()=>result.rendered({out:outputs[select.selectedIndex].bytes});
    return {
      mountResult(holder) {
        select=el('select',{id:'morphTake','aria-label':'Morph step',onchange:show});
        choices=el('label',{hidden:true},'Morph step ',select);
        holder.append(choices);
        result.mountResult(holder);
      },
      // Fills the menu in numeric order and shows the first step.
      rendered(data) {
        outputs=(data.outs || [{name:'out.ana',bytes:data.out}])
          .slice().sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}));
        select.replaceChildren(...outputs.map((take,index)=>new Option('Step '+(index+1),take.name)));
        choices.hidden=outputs.length===1;
        const status=show();
        return outputs.length>1 ? 'Rendered · '+outputs.length+' analysis files' : status;
      },
      hasData:()=>result.hasData(),
      get bytes() { return result.bytes; }
    };
  };
  const result=S.result('Morphed analysis');
  S.process('MORPH','newmorph','newmorph','newmorph',{
    ...result,
    intro:'Interpolate dominant peaks of two spectra, tune one to the other, or render a set of intermediate analyses.',
    modes:S.modes('Average peaks, linear','Average peaks, cosinusoidal','Channel peaks, linear','Channel peaks, cosinusoidal',
      'Harmonic field, linear','Harmonic field, cosinusoidal','Separate files for successive morph steps'),
    params:[
      M.firstTime('stagger','Delay before file 2 enters',1,{modes:timed}),
      M.firstTime('startmorph','Start of morph',1,{modes:timed}),
      M.endTime('endmorph','End of morph',{modes:timed}),
      M.exponent('exponent','Interpolation exponent',{modes:timed}),
      S.integer('peaks','Spectral peaks used',[1,16],8,'peaks'),
      S.integer('outcnt','Number of output files',[1,64],6,'files',{modes:[7]}),
      S.toggle('envelope','-e','Retain the first loudness envelope'),
      S.toggle('onlyPeaks','-n','Interpolate peaks only'),
      S.toggle('freqOnly','-f','Use only the frequencies of peaks in file 2')
    ],
    argv:['stagger','startmorph','endmorph','exponent','peaks','outcnt','envelope','onlyPeaks','freqOnly'],
    outPattern:mode=>mode===7 ? '^out\\d+\\.ana$' : result.outPattern,
    transformCommand:(cmd,ctx)=>ctx.mode===7 ? cmd : result.transformCommand(cmd,ctx),
    modules:[{use:'morphAnalysisSet',key:'textResult'},M.sources],
    check(s,c) {
      if(c.mode===7) return '';
      if(s.startmorph<s.stagger) return 'CDP: “start of amp interpolation is set before entry of 2nd soundfile.”';
      if(s.endmorph>Math.min(c.d,M.second(c).d+s.stagger)) return 'CDP: “end of interpolation is beyond end of one of soundfiles.”';
      if(s.endmorph<=s.startmorph) return 'CDP: “interpolation starttime is after (or equal to) its endtime.”';
      return '';
    },
    notes:[{id:'MORPH-001',text:'Mode 7 writes numbered .ana files starting at 0. CDP hardcodes the legacy analysis suffix even when the inputs are PVOC-EX.'}]
  });
})();
