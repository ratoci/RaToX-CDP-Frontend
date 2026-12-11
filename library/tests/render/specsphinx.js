module.exports={
  program:'specsphinx',wav:'vox01.wav',analysisSource:{flags:['-c128']},analysisResult:true,
  prepareInputs:require('./spectral-combine-fixtures').analysis,
  list:[
    {name:'Impose amplitudes',mode:1,argv:['specsphinx','1','/in.ana','/in2.ana','/out.ana','-a0','-f0']},
    {name:'Multiply with changing original balance',mode:2,automation:{bias:{curve:true,points:[[0,-1],[1,1]]}}}
  ]
};
