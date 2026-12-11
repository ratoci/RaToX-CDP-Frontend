const assert = require('node:assert/strict');

async function load(page, selector, name, bytes, target) {
  await page.locator(selector).setInputFiles({name, mimeType:'application/octet-stream',buffer:Buffer.from(bytes)});
  await page.locator(target).getByText(name,{exact:false}).waitFor();
}

exports.second=async ({page,scenario,inputPath,inputBytes})=>{
  if(scenario.missing) return {};
  const name='in2.'+inputPath.split('.').at(-1);
  await load(page,'#lsLoad1',name,inputBytes,'#lsList');
  return {['/'+name]:inputBytes};
};

exports.grabPair=async ({page,scenario,cdp})=>{
  const wav=require('node:fs').readFileSync(require('node:path').join(__dirname,'../wav/vox01.wav'));
  const r=await cdp.run('pvoc',['anal','1','/fixture.wav','/fixture.ana','-c128'],
    {inputs:{'/fixture.wav':wav},outputs:['/fixture.ana']});
  assert.ok(r.outputs['/fixture.ana']);
  const inputs={};
  for(const [name,time] of [['in.ana','.12'],['in2.ana','.55']]) {
    const path='/'+name;
    const grab=await cdp.run('spec',['grab','/fixture.ana',path,time],{inputs:r.outputs,outputs:[path]});
    const bytes=scenario.multiple && name==='in2.ana' ? r.outputs['/fixture.ana'] : grab.outputs[path];
    assert.ok(bytes);
    await load(page,name==='in.ana' ? '#file' : '#lsLoad1',name,bytes,'#lsList');
    inputs[path]=bytes;
  }
  return inputs;
};
