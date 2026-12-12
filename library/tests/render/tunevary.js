module.exports={
  program:'tunevary',wav:'vox01.wav',analysisSource:{flags:['-c128']},analysisResult:true,
  list:[
    {name:'Move between two harmonic templates',argv:['tunevary','/in.ana','/out.ana','/pitch_template.txt','-f1','-c1']},
    {name:'Move the bass cutoff',parameters:{cutOn:true},automation:{bcut:{curve:true,points:[[0,12],[1,150]]}}},
    {name:'Require two rows',preset:{pitch_template:'0 60\n'},problem:/at least two lines/},
    {name:'Require increasing time from zero',preset:{pitch_template:'0 60\n0 61\n'},problem:/do not increase/},
    {name:'Require equal counts',preset:{pitch_template:'0 60\n1 60 70\n'},problem:/different number/},
    {name:'Reject pitches outside MIDI range',preset:{pitch_template:'0 60\n1 130\n'},problem:/outside frq range/}
  ]
};
