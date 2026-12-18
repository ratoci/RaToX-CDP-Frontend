const modes = Array.from({length:10},(_,i)=>i+1);
module.exports={program:'cascade',wav:'mono-a.wav',dataPanel:true,list:[
  ...modes.map(mode=>({name:'mode '+mode,mode,parameters:{seed:17},automation:{echos:{value:2},clipsize:mode===1?{curve:true,points:[[0,.25],[2,.4]]}:{value:.25}},channels:mode===1||mode===6?1:mode%5===2||mode%5===3?2:8})),
  {name:'short cut',mode:6,preset:{cuts:'.005 .5\n'},problem:/Invalid clip length/},
  {name:'too few cuts',mode:6,preset:{cuts:'.5\n'},problem:/more than 1 clip/},
  {name:'cuts outside source',mode:6,preset:{cuts:'3 4\n'},problem:/Less than 2 valid clip/},
  {name:'invalid maximum clip',automation:{clipmax:{value:.002}},problem:/Clipmax value invalid/},
  {name:'invalid maximum echo curve',automation:{echosmax:{curve:true,points:[[0,0],[1,2]]}},problem:/echomax contains invalid/},
  {name:'invalid shred number curve',automation:{shredno:{curve:true,points:[[0,1],[1,2]]}},problem:/Invalid shred number/},
  {name:'invalid shred count curve',automation:{shredcnt:{curve:true,points:[[0,1],[1,2]]}},problem:/Invalid shred count/},
  {name:'paired shred parameters',automation:{shredno:{value:2}},problem:/must both be set/},
  {name:'shred source needs shredding',parameters:{shredSource:true},problem:/To shred the source/},
  {name:'shred lengths',automation:{clipsize:{value:.04},shredno:{value:4},shredcnt:{value:1}},problem:/Shortest segment/},
  {name:'mono-only panning',mode:2,wav:'stereo.wav',problem:/Input must be mono/}
],async afterRender(page,s){if(await page.evaluate(()=>CDP.page.result.channels)!==s.channels)throw Error('Incorrect output channel count');}};
