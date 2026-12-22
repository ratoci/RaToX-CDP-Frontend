// FRFRACTAL · standnew/frfractal.c:501–556, 968–990, 1115–1311.
(() => {
  function maxCuts(d,rate,ms){const frames=Math.round(d*rate),splice=Math.round(ms*rate/1000);let seg=2,cuts=1;while(seg<Math.floor(frames/(3*splice))){seg*=2;cuts++;}return cuts-1;}
  function estimate(s,c){return c.d*2**s.layers;}
  CDP.process({
    key:'frfractal',program:'frfractal',argv0:'fractal',title:'FRFRACTAL',manual:'frfractal',manualLabel:'CDP usage text',engine:['frfractal'],
    paths:{cdp: 'Outside the CDP manuals › MISC › FRFRACTAL',command:'frfractal fractal'},
    intro:'Split the sound into progressively smaller segments, copy and reverse the segment order at each layer, joining with splices. This is separate from DISTORT FRACTAL WAVE.',
    params:[
      {id:'layers',native:'layers',type:'integer',desc:'Fractal layers',range:[2,100],init:(d,r)=>Math.max(2,Math.min(8,maxCuts(d,r,15)))},
      {id:'splice',native:'splicelen',flag:'-s',type:'integer',desc:'Splice length',range:[2,50],unit:'ms',init:15,common:'splice'}
    ],
    argv:['layers','splice'],readout(s,c){return 'Native maximum layers for this source and splice: '+maxCuts(c.d,c.rate,s.splice)+'. Estimated duration before splice overlap: '+CDP.util.fmt(estimate(s,c),2)+' s.';},
    check(s,c){const cuts=maxCuts(c.d,c.rate,s.splice);if(s.layers>cuts)return 'Maximum number of fractal cuts for this file = '+cuts+'.';
      const bytes=estimate(s,c)*c.rate*c.source.channels*4, pattern=2**(2*s.layers-1)*8;
      if(bytes+pattern>128*1024*1024)return 'Estimated output and pattern storage exceed the 128 MiB browser safety limit. Reduce layers or use a shorter source.';return '';},
    notes:[{id:'FRFRACTAL-001',text:'The executable is frfractal, even though usage says fractal (frfractal.c:995, 1052).'},
      {id:'FRFRACTAL-002',text:'The pattern doubles at each layer and uses 2^(layers−1) segments, so the approximate output length is source duration × 2^layers before splice overlaps and the tail. Pattern arrays grow as 2^(2×layers−1) (1120–1168). CDP also limits cuts according to source length and splice (968–990). The page refuses estimates above its browser limit.'}]
  });
})();
