(() => {
 const S=SPECTRUM_TEXT;
 CDP.process({key:'notchinvert',program:'notchinvert',title:'NOTCHINVERT',manual:'notchinvert',manualLabel:'CDP usage text',engine:['notchinvert'],input:'none',dataPanel:'editor',paths:{cdp: 'Outside the CDP manuals › MISC › NOTCHINVERT',command:'notchinvert'},intro:'Invert spectral notches from frequency/amplitude graph data.',textResult:true,outputPath:()=>'/out.txt',outPattern:'^out\\.txt$',
 params:[S.rateField,S.N('minnotch','Minimum notch depth',[0,1],0)],modules:[S.field(SPECTRUM_GRAPH,'Spectrum data (datafile, increasing frequency 0–Nyquist Hz, amplitude 0–1)'),{use:'spectrumPairResult',key:'textResult'}],argv:['@module:spectrum','@out','rate','minnotch'],check:SPECTRUM_STANDALONE_CHECK,
 notes:[{id:'NOTCHINVERT-001',text:'science/notchinvert.c:76–98 accepts minnotch as an optional final value, not a flag; default 0. The page sends that value explicitly.'}]
 });
})();
