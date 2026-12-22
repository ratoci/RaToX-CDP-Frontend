// SPECTRUM FORMAT · new/spectrum.c:741–743, 1388–1410, 1720–1797, 2622–2705.
(() => {
  const S=SPECTRUM_TEXT;
  CDP.process({
    key:'spectrumformat',program:'spectrum',argv0:'format',title:'SPECTRUM FORMAT',manual:'spectrumformat',manualLabel:'CDP usage text',engine:['spectrum'],
    input:'none',dataPanel:true,paths:{cdp: 'Outside the CDP manuals › MISC › SPECTRUM › FORMAT',command:'spectrum format'},
    intro:'Convert a graph of frequency and amplitude to the native FIXED format. The output encodes peaks as positive frequencies, troughs as negative, and unspecified channel-centre frequencies as zero.',
    params:[S.pointsField,S.rateField,{id:'a',type:'switch',flag:'-a',desc:'Undocumented option (no effect in this engine)'}],
    modules:[S.field(),{use:'textResult',label:'Formatted spectrum',name:'spectrum-format.txt'}],
    outputPath:()=>'/out.txt',outPattern:'^out\\.txt$',textResult:true,argv:['@out','@module:spectrum','points','rate','a'],
    check(s,c){return S.pointsProblem(s.points,false)||S.validate(c.module('spectrum').text(),S.rate(s)/2);},
    readout(s,c){const t=c.module('spectrum').text(),n=S.countFormat(t,s.points,S.rate(s));return 'Estimated FORMAT pairs: '+n+'; FIXED requires '+(s.points/2+1)+'.'+(n!==s.points/2+1?' The graph is too sparse for FIXED.':'');},
    notes:[{id:'SPECTRUM-003',text:'FORMAT advances only one channel per incoming pair (2622–2705). A sparse graph can give fewer pairs than FIXED requires. FORMAT itself accepts it.'},
      {id:'SPECTRUM-005',text:'The unlisted -a switch is parsed (743), but specformat() never reads it; checked with and without the flag.'}]
  });
})();
