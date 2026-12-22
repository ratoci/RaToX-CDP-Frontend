module.exports={program:'hfperm',generator:true,textModes:[3,4],collectPrefix:'/out',dataPanel:true,list:[
  ...[1,2,3,4].map(mode=>({name:'mode '+mode,mode,parameters:{minset:2,nd:.05,gd:.02,pd:.03},...(mode===2?{numberedWavs:true,fileCount:3}:{})})),
  {name:'flags',mode:4,parameters:{minset:2,minonly:true,smallfirst:true,altsort:true,octelim:true}},
  {name:'invalid notes',mode:4,preset:{notes:'128'},problem:/Enter MIDI pitches/},
  {name:'insufficient pitches',mode:4,parameters:{minset:4},problem:/Minimum chord size/},
  {name:'excessive estimate',mode:4,preset:{notes:'60 61 62 63 64 65 66 67 68 69 70 71 72 73 74 75 76 77'},problem:/too large/}
]};
