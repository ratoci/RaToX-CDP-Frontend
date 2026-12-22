const add=require('./spec-analysis-sources');
module.exports={program:'specav',wav:'mono-a.wav',analysisSource:{flags:['-c1024']},textSet:true,textSetFirst:1,prepareInputs:opts=>opts.scenario.mode===2&&!opts.scenario.missing?add({...opts,scenario:{...opts.scenario,fft:'-c1024'}}):{},list:[
 {name:'one average',mode:1,parameters:{starttime:.1,endtime:.4}},
 {name:'two-source average normalized',mode:2,parameters:{starttime:.1,endtime:.4,normalize:true}},
 {name:'three-source average',mode:2,additional:2,addSlots:true,parameters:{starttime:.1,endtime:.4}},
 {name:'groups of eight',mode:3,parameters:{groupcnt:8},fileCount:87},
 {name:'native clamp to shorter second analysis',mode:2,cutReference:true,parameters:{starttime:.1,endtime:1}},
 {name:'missing second source',mode:2,missing:true,problem:/Load source 2/}
]};
