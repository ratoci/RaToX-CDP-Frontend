const assert = require('node:assert/strict');
exports.reference = async ({page, scenario, cdp, inputPath, inputBytes}) => {
  if (scenario.missing) return {};
  const output = '/pitch.wav';
  const r = await cdp.run('repitch', ['getpitch','1',inputPath,'/tracked.ana','/pitch','-z'],
    {inputs: {[inputPath]: inputBytes}, outputs: [output]});
  assert.ok(r.outputs[output]);
  await page.locator('#specPitchFile').setInputFiles({name: 'pitch.frq', mimeType: 'application/octet-stream',
    buffer: Buffer.from(r.outputs[output])});
  await page.locator('#sourceModules [role="status"]').getByText('pitch.frq', {exact: true}).waitFor();
  return {[output]: r.outputs[output]};
};
