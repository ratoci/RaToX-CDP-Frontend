module.exports={
  program:'newmorph',wav:'vox01.wav',analysisSource:{flags:['-c128']},binaryModes:[2,3],textModes:[1],
  list:[
    {name:'Extract a native peak list',mode:1,parameters:{peakcnt:3},argv:['newmorph2','1','/in.ana','/out.txt','3']},
    {name:'Linear morph to a frequency list',mode:2,parameters:{peakcnt:3},automation:{rand:{value:0}}},
    {name:'Cosinusoidal morph with a randomisation curve',mode:3,parameters:{peakcnt:3},
      automation:{rand:{curve:true,points:[[0,0],[1,.2]]}}},
    {name:'Require a positive interpolation span',mode:2,parameters:{startmorph:.3,endmorph:.3},problem:/interpolation starttime/},
    {name:'Reject target beyond Nyquist',mode:2,preset:{peaksfile:'25000\n'},problem:/Invalid peak data/},
    {name:'Reject more frequencies than bins',mode:2,preset:{peaksfile:'10\n'.repeat(129)},problem:/Too many peak frqs/}
  ]
};
