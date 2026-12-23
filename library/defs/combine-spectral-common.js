(() => {
  const S=SPECTRAL;
  const inputs=(first='First analysis (infile)',second='Second analysis (infile2)',more=false) => ({
    use:'labelledSources',analysis:true,roles:[first,second],...(more ? {more:n=>'Analysis '+n+' (infile'+n+')'} : {})
  });
  // Registers one COMBINE page with its analysis inputs and the standard analysis result.
  const register=(key,process,config,program='combine')=>{
    const {roles,more,resultLabel,...def}=config;
    const result=S.result(resultLabel);
    S.process('COMBINE',key,program,process,{
      ...result,...def,modules:[...result.modules,inputs(roles?.[0],roles?.[1],more)]
    });
  };
  window.SPECTRAL_COMBINE={register};
})();
