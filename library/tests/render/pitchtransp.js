module.exports = {
  program: 'pitch', wav: 'vox01.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  list: [1,2,3,4,5,6].map(mode => ({name:'Transpose bands, mode '+mode,mode,
    automation:{shift:{value:mode===5?-7:7},up:{value:7},down:{value:-7}}})).concat([
    {name:'Animate an octave split',mode:1,automation:{frq_split:{curve:true,points:[[0,440],[1,1000]]}}},
    {name:'Reject zero depth',mode:1,automation:{depth:{value:0}},problem:/non-varying depth value of zero/},
    {name:'Reject the split and shift combination',mode:4,automation:{frq_split:{value:20000},shift:{value:12}},problem:/Shift incompatible/},
    {name:'Mode six reports upper shift incompatibility separately',mode:6,automation:{frq_split:{value:20000},up:{value:12}},problem:/Shift above/},
    {name:'Reject movement below the available band',mode:6,automation:{frq_split:{value:10},down:{value:-24}},problem:/Shift below/}
  ])
};
