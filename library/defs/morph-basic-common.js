(() => {
  const S=SPECTRAL;
  const maximum=(n)=>(...a)=>Math.max(0,(S.frames(...a)-n)*S.hop(...a));
  const twoWindows=(...a)=>2*S.hop(...a);
  const firstTime=(id,desc,remaining,opts={})=>S.number(id,desc,[0,maximum(remaining)],0,'s',
    {rangeText:'0 s to file 1 duration minus '+remaining+' analysis '+(remaining===1?'window':'windows'),...opts});
  const endTime=(id,desc,opts={})=>S.number(id,desc,[twoWindows,32767],(d,...a)=>Math.max(twoWindows(d,...a),Math.min(d/2,.25)),'s',
    {rangeText:'two analysis windows to 32767 s',...opts});
  const exponent=(id,desc,opts={})=>S.number(id,desc,[.02,50],1,'',opts);
  const sources={use:'labelledSources',analysis:true,roles:['Starting analysis (infile1)','Destination analysis (infile2)']};
  const second=ctx=>ctx.module('labelledSources').list()[1];
  // Registers one MORPH page with its two analysis inputs.
  const apply=(name,def)=>{
    const result=S.result('Interpolated analysis');
    S.process('MORPH','morph'+name,'morph',name,{...result,...def,modules:[...result.modules,sources]});
  };
  window.MORPH_BASIC={firstTime,endTime,twoWindows,exponent,sources,second,apply};
})();
