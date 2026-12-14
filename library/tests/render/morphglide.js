module.exports={
  program:'morph',generator:true,analysisResult:true,prepareInputs:require('./spectral-morph-fixtures').grabPair,
  list:[
    {name:'Interpolate two distinct grabbed windows',parameters:{duration:.2},argv:['glide','/in.ana','/in2.ana','/out.ana','0.2']},
    {name:'Require single-window files',multiple:true,problem:/requires two single-window/}
  ]
};
