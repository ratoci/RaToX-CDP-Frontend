module.exports={
  program:'spectune',wav:'vox01.wav',analysisSource:{flags:['-c128']},binaryModes:[1,2,3,5],textModes:[4,6],
  list:[
    ...[1,2,3].map(mode=>({name:'Tune by the detected pitch, mode '+mode,mode})),
    {name:'Print detected pitch',mode:4,textStdout:true},
    {name:'Tune peaks to harmonics',mode:5},
    {name:'Write median pitches by segment',mode:6,preset:{segmentation:'0\n0.6\n1.15\n'}},
    {name:'Reverse pitch bounds',mode:1,parameters:{lop:80,hip:60},problem:/pitch limits are not compatible/},
    {name:'Reverse search bounds',mode:1,parameters:{stim:0.9,etim:0.1},problem:/searchtime limits are not compatible/},
    {name:'Out-of-range tuning value',mode:2,preset:{tuning:'127\n'},problem:/Pitch out of range/},
    {name:'Unordered segmentation',mode:6,preset:{segmentation:'0\n0.4\n0.2\n'},problem:/Time out of order/},
    {name:'Segment too short',mode:6,preset:{segmentation:'0\n0.02\n1\n'},problem:/Segment length too short/}
  ]
};
