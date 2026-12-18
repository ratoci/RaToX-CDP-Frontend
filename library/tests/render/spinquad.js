const second={selector:'#lsLoad1',file:'stereo.wav',path:'/in2.wav'};
module.exports={program:'spin',wav:'stereo.wav',dataPanel:true,list:[
  {name:'two stereo sounds with rate curve',mode:1,auxWav:second,automation:{rate:{curve:true,points:[[0,.5],[2,1]]}},parameters:{chns:5},channels:5},
  {name:'bare centre',mode:2,auxWav:second,parameters:{chns:5},channels:5},
  {name:'out-of-range centre',auxWav:second,parameters:{chns:5,cntr:6},problem:/Centre channel is not/},
  {name:'inverted centre range',auxWav:second,parameters:{cmn:.9,cmx:.5},problem:/Minimum level at centre/},
  {name:'requires stereo',auxWav:{...second,file:'mono-a.wav'},problem:/Input sounds must be stereo/}
],async afterRender(page,s){if(await page.evaluate(()=>CDP.page.result.channels)!==s.channels)throw Error('Incorrect output channel count');}};
