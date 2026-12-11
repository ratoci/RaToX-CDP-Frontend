module.exports={
  program:'combine',wav:'vox01.wav',analysisSource:{flags:['-c128']},analysisResult:true,
  prepareInputs:require('./spectral-combine-fixtures').analysis,
  list:[
    {name:'Compare three analyses',third:true}
  ]
};
