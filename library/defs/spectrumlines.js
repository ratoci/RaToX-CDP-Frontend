// SPECTRUM LINES · new/spectrum.c:751–757, 788–834, 1388–1419, 1720–1747.
(() => {
  const S=SPECTRUM_TEXT,{N,I}=S;
  // MODULE: spectrum lines result. Analysis in mode 1, text in mode 2.
  CDP.modules.spectrumLinesResult=ctx=>{
    const a=CDP.modules.generatedAnalysis(ctx,{label:()=> 'Spectrum analysis',suffix:()=> 'lines'}),t=CDP.modules.textResult(ctx,{name:'spectrum-lines.txt',label:'Filter breakpoint file',modes:[2]});
    let ap,tp;
    return {mountResult(holder){ap=CDP.util.el('div',{});tp=CDP.util.el('div',{});holder.append(ap,tp);a.mountResult(ap);t.mountResult(tp);},
      update(){ap.hidden=ctx.mode!==1;tp.hidden=ctx.mode!==2;t.update();},
      rendered(data){return ctx.mode===1?a.rendered(data):t.rendered(data);},get bytes(){return a.bytes;},get text(){return t.text;},hasData:()=>a.hasData()||t.hasData()};
  };
  CDP.process({
    key:'spectrumlines',program:'spectrum',argv0:'lines',title:'SPECTRUM LINES',manual:'spectrumlines',manualLabel:'CDP usage text',engine:['spectrum','pvoc'],
    input:'none',dataPanel:true,paths:{cdp: 'Outside the CDP manuals › MISC › SPECTRUM › LINES',command:'spectrum lines'},
    intro:'Generate a spectral analysis or a corresponding filter file from individual frequency/amplitude lines.',
    modes:[{label:'Spectral analysis'},{label:'Filter data'}],textResult:true,outputPath:m=>m===1?'/out.ana':'/out.txt',
    outPattern:m=>m===1?'^out\\.ana$':'^out\\.txt$',
    params:[{...S.pointsField,modes:[1]},S.rateField,N('duration','Output duration',[0,32767],10,'s',{common:'duration'}),
      I('harmonics','Added harmonics',[0,64],0,{modes:[1]}),N('rolloff','Harmonic rolloff',[-96,0],0,'dB',{modes:[1]}),
      N('datafoot','Input lowest frequency',[0,48000],0,'Hz'),N('datatop','Input highest frequency',[0,48000],22050,'Hz'),
      N('specfoot','Output lowest frequency',[0,48000],0,'Hz'),N('spectop','Output highest frequency',[0,48000],22050,'Hz'),
      N('max','Maximum channel amplitude',[.001,1],1,'',{modes:[1],common:'gain'}),N('datawarp','Frequency warp',[.1,10],1),N('ampwarp','Amplitude warp',[1,100],1)],
    modules:[S.field(S.lines,'Spectral lines (indatafile, increasing frequency ≥0 Hz, amplitude ≥0)'),{use:'spectrumLinesResult',key:'textResult'}],
    argv:['@out','@module:spectrum','points','rate','duration','harmonics','rolloff','datafoot','datatop','specfoot','spectop','max','datawarp','ampwarp'],
    check(s,c){if(c.mode===1){const err=S.pointsProblem(s.points);if(err)return err;}return S.validate(c.module('spectrum').text());},
    notes:[{id:'SPECTRUM-001',text:'Mode 2 requires sample rate immediately after the data file, although omitted in usage. The setup string retains the sample rate field (spectrum.c:754), and the page sends it.'}]
  });
})();
