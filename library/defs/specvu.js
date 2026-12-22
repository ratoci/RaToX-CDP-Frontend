(() => {
 const {I}=SPECTRUM_TEXT,last=a=>Math.floor(((a?.frames??690)-1)/4);   // SPECVU-002: window n of the command is window 4n of the file
 CDP.modules.specvuResult=ctx=>{
  const t=CDP.modules.spectralTextWindows(ctx,{modes:[1,2],label:'Native analysis text'}),{el}=CDP.util;let extrema;
  return {mountResult(holder){t.mountResult(holder);extrema=el('dl',{hidden:true});holder.append(extrema);},update(){t.update();extrema.hidden=ctx.mode!==2||!t.hasData();},rendered(data){const status=t.rendered(data);extrema.replaceChildren();if(ctx.mode===2){const a=MISC_FIELDS.rows(t.text).flat();['Minimum absolute frequency (Hz)','Maximum absolute frequency (Hz)','Minimum amplitude','Maximum amplitude'].forEach((label,i)=>extrema.append(el('dt',{text:label}),el('dd',{text:String(a[i]??'—')})));extrema.hidden=false;}return status;},get text(){return t.text;},hasData:t.hasData};
 };
 CDP.process({key:'specvu',program:'specvu',argv0:'specvu',title:'SPECVU',manual:'specvu',manualLabel:'CDP usage text',engine:['specvu','pvoc'],sourceFile:CDP.analysisSource.wav,refreshInitials:true,paths:{cdp: 'Outside the CDP manuals › MISC › SPECVU',command:'specvu specvu'},intro:'Extract one native amplitude/frequency window, or report the analysis frequency and amplitude extrema.',modes:[{label:'One analysis window'},{label:'Frequency and amplitude limits'}],textResult:true,outputPath:()=>'/out.txt',outPattern:'^out\\.txt$',
 params:[I('windowno','Analysis window index',[0,(_d,_r,_c,a)=>last(a)],(_d,_r,_c,a)=>Math.floor(last(a)/2),{rangeText:'0 to a quarter of the window count, see Engine notes',modes:[1]})],modules:[{use:'specvuResult',key:'textResult'}],argv:['windowno'],
 readout(s,c){return c.mode===1&&c.source?'CDP will extract window '+4*s.windowno+' of 0–'+(c.source.frames-1)+', at '+CDP.util.fmt(4*s.windowno/c.source.frameRate,3)+' s.':'';},
 notes:[{id:'SPECVU-001',text:'new/specvu.c:620–622 sets the upper bound to the window count, but its seek in 1074–1089 uses a zero-based window offset. Neither the last value nor any value above a quarter of the count is a valid window.'},
  {id:'SPECVU-002',text:'Mode 1 extracts window 4 × windowno, not windowno. get_window() multiplies the seek by sizeof(float), but sndseekEx() already counts samples (new/specvu.c:1074–1079). Checked: 1 gives window 4, 10 gives window 40, 174 gives window 696 of a 698-window file, 175 stops the engine. Only every fourth window can be reached.'}]
 });
})();
