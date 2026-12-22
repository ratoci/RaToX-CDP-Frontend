module.exports={program:'frfractal',wav:'mono-a.wav',list:[
  {name:'mono 4 layers',parameters:{layers:4}},
  {name:'stereo 3 layers and splice',wav:'stereo.wav',parameters:{layers:3,splice:10}},
  {name:'source too short for layers',wav:'cycle-100.wav',parameters:{layers:4,splice:15},problem:/Maximum number of fractal cuts/},
  {name:'large output guard',noise:10,parameters:{layers:10,splice:2},problem:/browser safety limit/}
]};
