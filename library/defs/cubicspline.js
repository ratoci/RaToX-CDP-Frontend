(() => {
 const S=SPECTRUM_TEXT;
 CDP.process({key:'cubicspline',program:'cubicspline',title:'CUBICSPLINE',manual:'cubicspline',manualLabel:'CDP usage text',engine:['cubicspline'],input:'none',dataPanel:'editor',paths:{cdp: 'Outside the CDP manuals › MISC › CUBICSPLINE',command:'cubicspline'},intro:'Smooth native frequency/amplitude pairs using cubic spline interpolation at the requested analysis resolution.',textResult:true,outputPath:()=>'/out.txt',outPattern:'^out\\.txt$',
 params:[S.I('points','Analysis points',[2,32768],1024,{native:'pointcnt',rangeText:'power of two, at least 2; editor limit 32768'}),S.rateField,{id:'zeroTail',type:'switch',flag:'-s',desc:'Preserve zeroed high-frequency tail'}],
 modules:[S.field(SPECTRUM_GRAPH,'Spectrum data (datafile, increasing frequency 0–Nyquist Hz, amplitude 0–1)'),{use:'spectrumPairResult',key:'textResult',clipSummary:true}],argv:['@module:spectrum','@out','points','rate','zeroTail'],check(s,c){if(s.points<2||(s.points&(s.points-1))!==0)return 'Analysis points must be a power of two.';return SPECTRUM_STANDALONE_CHECK(s,c);},
 notes:[{id:'CUBICSPLINE-001',text:'science/cubicspline.c:430–435 prints an INFO for each clipped smoothed point. The page groups these messages into one count without changing the generated data.'}]
 });
})();
