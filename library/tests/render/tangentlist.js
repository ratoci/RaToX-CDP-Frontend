module.exports={program:'tangent',wav:'mono-a.wav',dataPanel:true,textOutput:'/out.mmx',list:[
    {name:'angular tangent with jitter curve',mode:1,auxWav: {selector:'#lsLoad1',file:'mono-b.wav',path:'/in2.wav'},automation:{jitter:{curve:true,points:[[0,0],[8,.1]]}}},
    {name:'skewed tangent',mode:2,auxWav: {selector:'#lsLoad1',file:'mono-b.wav',path:'/in2.wav'},parameters:{skew:.25}},
    {name:'invalid input list',mode:1,auxWav: {selector:'#lsLoad1',file:'mono-b.wav',path:'/in2.wav'},paste:{path:'/sources.txt',text:'/in.wav\n/missing.wav\n'},problem:/at least two staged/}],async afterRender(page){if(!await page.locator('#textOut').innerText())throw Error('Missing mixfile');}};
