module.exports={
  program:'specross',wav:'vox01.wav',analysisSource:{flags:['-c128']},analysisResult:true,random:true,
  prepareInputs:require('./spectral-combine-fixtures').analysis,
  list:[
    {name:'Interpolate the partials',automation:{interp:{curve:true,points:[[0,0.2],[1,1]]}}},
    {name:'Reject reversed pitch limits',parameters:{lo:200,hi:100},problem:/Impossible pitch range/}
  ]
};
