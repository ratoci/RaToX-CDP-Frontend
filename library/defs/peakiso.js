(() => {
 const S=SPECTRUM_TEXT;
 CDP.process({key:'peakiso',program:'peakiso',title:'PEAKISO',manual:'peakiso',manualLabel:'CDP usage text',engine:['peakiso'],input:'none',dataPanel:'editor',paths:{cdp: 'Outside the CDP manuals › MISC › PEAKISO',command:'peakiso'},intro:'Isolate spectral peaks separated by notches of the specified minimum depth.',textResult:true,outputPath:()=>'/out.txt',outPattern:'^out\\.txt$',
 params:[S.rateField,S.N('minnotch','Minimum separating notch depth',[0,1],0)],modules:[S.field(SPECTRUM_GRAPH,'Spectrum data (datafile, increasing frequency 0–Nyquist Hz, amplitude 0–1)'),{use:'spectrumPairResult',key:'textResult'}],argv:['@module:spectrum','@out','rate','minnotch'],check:SPECTRUM_STANDALONE_CHECK,
 notes:[{id:'PEAKISO-001',text:'science/peakiso.c:75–97 accepts minnotch as an optional final value, not a flag; default 0. The page sends that value explicitly.'}]
 });
})();
