module.exports={
  program:'morph',wav:'vox01.wav',analysisSource:{flags:['-c128']},analysisResult:true,prepareInputs:require('./spectral-morph-fixtures').second,
  list:[
    ...[1,2,3,4,5,6].map(mode=>({name:'Bridge level mode '+mode,mode,parameters:{customStart:true,customEnd:true,start:.05,end:.3}})),
    {name:'Reject a bridge ending before its start',mode:1,parameters:{customStart:true,customEnd:true,start:.6,end:.3},problem:/Starttime and endtime incompatible/},
    {name:'Reject a bridge before file 2',mode:1,parameters:{customStart:true,start:.1,offset:.3},problem:/before|beyond bridge starttime/}
  ]
};
