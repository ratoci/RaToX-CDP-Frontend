module.exports={
  program:'spectwin',wav:'vox01.wav',analysisSource:{flags:['-c128']},analysisResult:true,
  prepareInputs:require('./spectral-combine-fixtures').analysis,
  list:[
    ...[1,2,3,4].map(mode=>({name:'Envelope pairing '+mode,mode,parameters:{dupl:2,step:7,dec:.5},
      automation:{envint:{curve:true,points:[[0,0.3],[1,1]]},frqint:{value:.75}}})),
    {name:'PVOC-EX sources produce legacy analysis',mode:3,analysisSource:{format:'pvx',flags:['-c128']},outputFile:'/out.ana'},
    {name:'Reject excessive cumulative transposition',mode:1,parameters:{dupl:8,step:48},problem:/Transposition of .* too great/}
  ]
};
