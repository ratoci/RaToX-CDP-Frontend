module.exports={program:'spectrum',generator:true,binaryModes:[1],textModes:[2],dataPanel:true,list:[
  {name:'mode 1 spectral lines',mode:1,parameters:{duration:.2,harmonics:4,rolloff:-6,datatop:5000,spectop:10000,max:.9}},
  {name:'mode 2 filter data with sample rate',mode:2,parameters:{duration:.2,datatop:5000,spectop:10000}},
  {name:'mode 1 invalid points',mode:1,parameters:{points:1000},problem:/power of two/},
  {name:'mode 1 points too large',mode:1,parameters:{points:16384},problem:/too large/},
  {name:'negative spectral amplitude',mode:2,preset:{spectrum:'100 -1'},problem:/valid frequency/}
]};
