module.exports={
  program:'combine',wav:'vox01.wav',analysisSource:{flags:['-c128']},analysisResult:true,
  prepareInputs:require('./spectral-combine-fixtures').analysis,
  list:[
    {name:'Interleave three sources in eight-window groups',parameters:{leafsize:8},third:true}
  ]
};
