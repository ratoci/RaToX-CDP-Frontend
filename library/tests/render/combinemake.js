module.exports={
  program:'combine',wav:'vox01.wav',analysisSource:{flags:['-c128']},pitchSource:{},analysisResult:true,
  prepareInputs:require('./spectral-combine-fixtures').synthData,
  list:[
    {name:'Reconstruct from matching native data',envelope:false},
    {name:'Require a native formant file',skipFormants:true,problem:/Load formants/}
  ]
};
