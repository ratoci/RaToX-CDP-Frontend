module.exports={
  program:'combine',wav:'vox01.wav',analysisSource:{flags:['-c128']},analysisResult:true,
  prepareInputs:require('./spectral-combine-fixtures').analysis,
  list:[
    {name:'Subtract a changing amount',parameters:{negative:true},automation:{crossover:{curve:true,points:[[0,0],[1,0.7]]}}}
  ]
};
