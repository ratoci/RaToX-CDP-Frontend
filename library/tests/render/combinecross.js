module.exports={
  program:'combine',wav:'vox01.wav',analysisSource:{flags:['-c128']},analysisResult:true,
  prepareInputs:require('./spectral-combine-fixtures').analysis,
  list:[
    {name:'Partial amplitude replacement',automation:{interp:{curve:true,points:[[0,0.2],[1,1]]}}},
    {name:'Needs a second analysis',missing:true,problem:/Load source 2/}
  ]
};
