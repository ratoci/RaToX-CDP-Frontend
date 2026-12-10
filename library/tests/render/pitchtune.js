module.exports = {
  program: 'pitch', wav: 'vox01.wav', analysisSource: {flags:['-c128']}, analysisResult:true,
  list:[
    {name:'One target in Hz',mode:1,argv:['tune','1','/in.ana','/out.ana','440','-f1','-c1']},
    {name:'Fractional MIDI list with a moving focus',mode:2,preset:{pitch_template:'57.25\n62\n'},
      parameters:{traceOn:true,cutOn:true},automation:{focus:{curve:true,points:[[0,0.3],[1,1]]},trace:{value:4}}},
    {name:'Reject nonpositive Hz',mode:1,preset:{pitch_template:'0'},problem:/outside frq range/}
  ]
};
