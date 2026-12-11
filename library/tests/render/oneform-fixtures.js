const assert = require('node:assert/strict');

async function run(cdp, program, argv, inputs, path) {
  const r = await cdp.run(program, argv, {inputs, outputs: [path]});
  assert.ok(r.outputs[path], program + ' did not create its fixture: ' + r.stdout);
  return r.outputs[path];
}

exports.reference = async ({page, scenario, cdp, inputPath, inputBytes, wavBytes}) => {
  if (scenario.missing) return {};
  const format = scenario.pvx ? 'pvx' : 'ana';
  const analysisPath = '/fixture.' + format;
  const reuse = inputPath.endsWith('.' + format) && !scenario.different;
  const analysis = reuse ? inputBytes :
    await run(cdp, 'pvoc', ['anal','1','/in.wav',analysisPath, scenario.different ? '-c256' : '-c128'],
      {'/in.wav': wavBytes}, analysisPath);
  const a = reuse ? inputPath : analysisPath;
  const formants = await run(cdp, 'formants', ['get',a,'/whole.for','-f4'], {[a]: analysis}, '/whole.for');
  const bytes = await run(cdp, 'oneform', ['get','/whole.for','/in2.for','0.5'], {'/whole.for': formants}, '/in2.for');
  await page.locator('#formantReference').setInputFiles({name: 'single.for', mimeType: 'application/octet-stream', buffer: Buffer.from(bytes)});
  await page.locator('#sourceModules').getByText(/single\.for/).waitFor();
  return {'/in2.for': bytes};
};
