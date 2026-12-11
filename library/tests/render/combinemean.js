module.exports={
  program:'combine',wav:'vox01.wav',analysisSource:{flags:['-c128']},analysisResult:true,
  prepareInputs:require('./spectral-combine-fixtures').analysis,
  list:[
    ...[1,2,3,4,5,6,7,8].map(mode=>({name:'Mean type '+mode,mode,parameters:{chans:16,zero:mode%2===0}}))
  ]
};
