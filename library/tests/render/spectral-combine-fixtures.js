const assert = require('node:assert/strict');

exports.analysis = async ({page,scenario,cdp,inputPath,inputBytes}) => {
  if(scenario.missing) return {};
  const ext=inputPath.split('.').at(-1), second='/in2.'+ext;
  const scaled=await cdp.run('spec',['gain',inputPath,second,'0.5'],{inputs:{[inputPath]:inputBytes},outputs:[second]});
  const bytes=scaled.outputs[second];
  assert.ok(bytes,'SPEC GAIN did not make the second analysis');
  await page.locator('#lsLoad1').setInputFiles({name:'second.'+ext,mimeType:'application/octet-stream',buffer:Buffer.from(bytes)});
  await page.locator('#lsList').getByText(/second\./).waitFor();
  const inputs={[second]:bytes};
  if(scenario.third) {
    await page.locator('#lsAdd').setInputFiles({name:'third.'+ext,mimeType:'application/octet-stream',buffer:Buffer.from(inputBytes)});
    await page.locator('#lsList').getByText(/third\./).waitFor();
    inputs['/in3.'+ext]=inputBytes;
  }
  return inputs;
};

exports.synthData = async ({page,scenario,cdp,inputBytes,wavBytes}) => {
  const run=async (program,argv,inputs,path)=>{
    const r=await cdp.run(program,argv,{inputs,outputs:[path]});
    assert.ok(r.outputs[path],program+' did not create its fixture: '+r.stdout);
    return r.outputs[path];
  };
  const path='/fixture.ana';
  const analysis=await run('pvoc',['anal','1','/in.wav',path,'-c128'],{'/in.wav':wavBytes},path);
  const assets={};
  if(!scenario.skipFormants) assets['/in2.for']=await run('formants',['get',path,'/in2.for','-f4'],{[path]:analysis},'/in2.for');
  if(scenario.envelope) assets['/in3.evl']=await run('repitch',['analenv',path,'/in3.evl'],{[path]:analysis},'/in3.evl');
  for(const [name,bytes] of Object.entries(assets)) {
    const file=name.slice(1);
    await page.locator('#envel-'+file.replace('.','-')).setInputFiles({name:file,mimeType:'application/octet-stream',buffer:Buffer.from(bytes)});
    await page.locator('#processModules [role="status"]').getByText(file,{exact:true}).waitFor();
  }
  return assets;
};
