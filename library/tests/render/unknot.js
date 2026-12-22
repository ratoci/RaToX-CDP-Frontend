module.exports={program:'unknot',generator:true,textModes:[1,2,3],dataPanel:true,list:[
  {name:'mode 1 as opened',mode:1},
  {name:'mode 1 unknot',mode:1,parameters:{min:.01}},
  {name:'mode 2 knot, combinations and flags',mode:2,parameters:{min:.01,titles:true,endspace:true},preset:{combos:'1 2\n'}},
  {name:'mode 3 step count',mode:3,textStdout:true,parameters:{min:.01,clip:2}},
  {name:'invalid pattern start',mode:1,preset:{patterns:['0.1 60 1 1\n1 60 1 1\n','0 61 1 1\n1 61 1 1\n']},problem:/Pattern 1 must/},
  {name:'invalid combination',mode:1,preset:{combos:'1 1\n'},problem:/distinct valid pattern numbers/}
]};
