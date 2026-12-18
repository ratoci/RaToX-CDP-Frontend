module.exports={program:'crumble',wav:'mono-a.wav',dataPanel:true,list:[
  {name:'eight-channel splitting with a varying segment length',mode:1,parameters:{stt:.1,dur1:.2,dur2:.2},automation:{size:{curve:true,points:[[0,.15],[2,.2]]}},channels:8},
  {name:'sixteen-channel splitting',mode:2,parameters:{stt:.1,dur1:.2,dur2:.2,dur3:.2},automation:{size:{value:.15}},channels:16},
  {name:'reject channel out of range',mode:1,parameters:{orient:9},problem:/exceeds the output channel count/},
  {name:'reject split durations beyond end',parameters:{dur1:1.5,dur2:1},problem:/extends beyond end/},
  {name:'reject stereo input',wav:'stereo.wav',problem:/Input must be mono/}
],async afterRender(page,s){if(await page.evaluate(()=>CDP.page.result.channels)!==s.channels)throw Error('Incorrect output channel count');}};
