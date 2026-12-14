module.exports={
  program:'morph',wav:'vox01.wav',analysisSource:{flags:['-c128']},analysisResult:true,prepareInputs:require('./spectral-morph-fixtures').second,
  // The result is resynthesised once with pvoc synth and kept: Listen twice gives the same player source, no second synth.
  async afterRender(page,scenario) {
    if(scenario.problem || scenario.mode!==1) return;
    await page.click('#analysisListen');
    await page.waitForFunction(()=>!document.querySelector('#analysisAudio').hidden,null,{timeout:30000});
    const first=await page.locator('#analysisAudio').getAttribute('src');
    await page.click('#analysisListen');
    const second=await page.locator('#analysisAudio').getAttribute('src');
    if(!first || first!==second) throw Error('Listen did not keep the resynthesised WAV');
  },
  list:[
    {name:'Separate linear amplitude and frequency timings',mode:1,parameters:{as:.05,ae:.3,fs:.12,fe:.6}},
    {name:'Cosinusoidal morph in PVOC-EX',mode:2,analysisSource:{format:'pvx',flags:['-c128']},parameters:{as:.15,ae:.6,fs:.2,fe:.5,stagger:.1,expf:2}},
    {name:'Require both starts after file 2',mode:1,parameters:{stagger:.1},problem:/before entry of 2nd/},
    {name:'Require both ends within overlap',mode:1,parameters:{fe:3},problem:/beyond end of one/},
    {name:'Require a positive amplitude span',mode:1,parameters:{as:.3,ae:.3},problem:/amp interpolation starttime/},
    {name:'Require a positive frequency span',mode:1,parameters:{fs:.3,fe:.3},problem:/frq interpolation starttime/}
  ]
};
