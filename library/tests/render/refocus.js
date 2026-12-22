module.exports={program:'refocus',generator:true,textSet:true,dataPanel:true,list:[
  ...[1,2,3,4,5].map(mode=>({name:'mode '+mode,mode,duration:2,parameters:{bandcnt:3,seed:3},automation:{tstep:{value:.3}},fileCount:3})),
  {name:'ratio curve with excluded band and offset',mode:1,duration:2,parameters:{bandcnt:3,offset:.1,endAuto:false,end:1.9,not:2,seed:3},automation:{focratio:{curve:true,points:[[0,2],[2,4]]},tstep:{value:.3},trand:{value:.1}},fileCount:3},
  {name:'offset beyond duration',duration:2,parameters:{offset:2},problem:/Offset cannot/},
  {name:'end beyond duration',duration:2,parameters:{endAuto:false,end:3},problem:/end cannot be greater/},
  {name:'offset beyond end',duration:2,parameters:{offset:1,endAuto:false,end:.5},problem:/offset is beyond/}
]};
