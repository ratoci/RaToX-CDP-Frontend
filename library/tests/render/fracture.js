const env='0 0 0 .1 .4 .2 .8 .5 1 .7 .8 .9 .2 1 0\n';
module.exports={program:'fracture',wav:'mono-a.wav',dataPanel:true,list:[
  {name:'mode 1 with curve and seeded timing',mode:1,parameters:{chns:4,strms:4,seed:17},automation:{pulse:{curve:true,points:[[0,.25],[2,.4]]}},channels:4},
  {name:'mode 2 with fixed leading edge',mode:2,parameters:{chns:4,strms:4,seed:17},automation:{pulse:{value:.25}},channels:4},
  {name:'invalid channel count',mode:2,parameters:{chns:5},problem:/multiple of 4/},
  {name:'invalid fade sum',mode:2,parameters:{up:.5,dn:.5},problem:/Fade up and Fade down/},
  {name:'missing envelope',preset:{etab:''},problem:/No data found/},
  {name:'wrong envelope count',preset:{etab:'0 0 0\n'},problem:/Invalid number of entries/},
  {name:'invalid initial time',preset:{etab:'1'+env.slice(1)},problem:/start at zero/},
  {name:'invalid envelope endpoints',preset:{etab:env.replace('1 0\n','1 .1\n')},problem:/begin at/},
  {name:'envelope time and level limits',preset:{etab:env.replace('.1 .4','.1 1.5')},problem:/must lie between 0 and 1/},
  {name:'envelope must reach peak',preset:{etab:env.replace('.5 1','.5 .9')},problem:/does not rise/},
  {name:'zero stack interval in curve',automation:{stkint:{curve:true,points:[[0,0],[1,1]]}},problem:/Stacking value cannot be zero/},
  {name:'front reversal',mode:2,automation:{frnt:{curve:true,points:[[0,0],[1,1]]}},problem:/Front value must move/},
  {name:'mono input only',wav:'stereo.wav',problem:/Input must be mono/}
],async afterRender(page,s){if(await page.evaluate(()=>CDP.page.result.channels)!==s.channels)throw Error('Incorrect output channel count');}};
