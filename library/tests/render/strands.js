module.exports={
  program:'strands',generator:true,textModes:[1,3],textSet:true,collectPrefix:'/out',dataPanel:true,
  list:[
    {name:'mode 1 six pitch threads',mode:1,duration:.3,parameters:{bands:2,threads:3,seed:5},fileCount:6},
    {name:'mode 1 twist curve and 3D controls',mode:1,duration:.3,parameters:{bands:2,threads:3,seed:5,depth:1,gap:1},
      automation:{twist:{curve:true,points:[[0,3],[.3,4]]},rand:{value:.2}},fileCount:18},
    {name:'mode 2 sound audition',mode:2,duration:.3,parameters:{bands:2,threads:3,seed:5},numberedWavs:true,fileCount:1},
    {name:'mode 2 successive',mode:2,duration:.3,parameters:{bands:2,threads:3,seed:5,successive:true},numberedWavs:true,fileCount:1},
    {name:'mode 3 independent threads and controls',mode:3,duration:.3,parameters:{bands:2,seed:5,depth:1},preset:{threads:'2\n3\n'},fileCount:15},
    {name:'bottom above top',mode:1,parameters:{bot:90,top:84},problem:/Bottom pitch/},
    {name:'thread count mismatch',mode:3,parameters:{bands:2},preset:{threads:'3\n'},problem:/one thread count/},
    {name:'insufficient range',mode:1,parameters:{bands:4,bot:70,top:84,gap:3},problem:/minimum bandwidth/},
    {name:'turbulence fades out before laminar flow',mode:1,duration:2,parameters:{bands:2,threads:3,seed:5},fileCount:6,automation:{twist:{curve:true,points:[[0,3],[.9,3],[1,0],[2,0]]},turb:{curve:true,points:[[0,.5],[1,0],[2,0]]}}},
    {name:'turbulence point in laminar flow',mode:1,duration:2,parameters:{bands:2,threads:3},automation:{twist:{curve:true,points:[[0,3],[.9,3],[1,0],[2,0]]},turb:{curve:true,points:[[0,0],[1.2,.5],[2,.5]]}},problem:/Turbulence cannot/},
    {name:'turbulence in laminar flow',mode:1,automation:{twist:{value:0},turb:{value:.5}},problem:/Turbulence cannot/}
  ]
};
