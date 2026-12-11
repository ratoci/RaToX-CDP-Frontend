module.exports={
  program:'newmorph',wav:'vox01.wav',analysisSource:{flags:['-c128']},analysisResult:true,prepareInputs:require('./spectral-morph-fixtures').second,
  list:[
    ...[1,2,3,4,5,6].map(mode=>({name:'Peak interpolation mode '+mode,mode,parameters:{peaks:3,startmorph:.05,endmorph:.3}})),
    {name:'Three legacy analysis files in order',mode:7,parameters:{peaks:3,outcnt:3},outputFile:'/out0.ana'},
    {name:'Start after entry of file 2',mode:1,parameters:{stagger:.15},problem:/before entry of 2nd/},
    {name:'End within common time',mode:1,parameters:{endmorph:5},problem:/beyond end of one/},
    {name:'Start before end',mode:1,parameters:{startmorph:.3,endmorph:.3},problem:/interpolation starttime/}
  ],
  async afterRender(page,scenario) {
    if(scenario.mode!==7) return;
    const files=await page.locator('#morphTake option').evaluateAll(options=>options.map(o=>o.value));
    if(files.join(',')!=='out0.ana,out1.ana,out2.ana') throw Error('incorrect number or order of native analysis files');
    await page.selectOption('#morphTake','out2.ana');
    if(!(await page.locator('#analysisSave').textContent()).endsWith('-newmorph-3.ana')) throw Error('selected morph step is not downloadable');
  }
};
