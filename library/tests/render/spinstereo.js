module.exports={program:'spin',wav:'stereo.wav',dataPanel:true,list:[
  {name:'stereo rotation',mode:1,automation:{rate:{curve:true,points:[[0,.5],[2,1]]}},channels:2},
  {name:'wide centre',mode:2,parameters:{chns:4},channels:4},
  {name:'bare centre',mode:3,parameters:{chns:4},channels:4},
  {name:'out-of-range centre',mode:2,parameters:{chns:4,cntr:5},problem:/Centre channel is not/},
  {name:'inverted centre range',mode:2,parameters:{cmn:.9,cmx:.5},problem:/Minimum level at centre/},
  {name:'requires stereo',wav:'mono-a.wav',problem:/Input must be stereo/}
],async afterRender(page,s){if(await page.evaluate(()=>CDP.page.result.channels)!==s.channels)throw Error('Incorrect output channel count');}};
