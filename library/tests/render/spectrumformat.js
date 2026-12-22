module.exports={program:'spectrum',generator:true,textModes:[1],dataPanel:true,list:[
  {name:'dense graph',mode:1},
  {name:'sparse graph with -a',mode:1,parameters:{a:true},preset:{spectrum:'0 0\n100 1\n1000 .2\n10000 .1\n22050 0\n'}},
  {name:'not power of two',mode:1,parameters:{points:1000},problem:/power of two/},
  {name:'frequency outside nyquist',mode:1,preset:{spectrum:'0 0\n24000 1'},problem:/valid frequency/}
]};
