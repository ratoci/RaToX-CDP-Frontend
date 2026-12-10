const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const wav = name => fs.readFileSync(path.join(__dirname, '../wav', name));
async function native(cdp, program, argv, inputs, output) {
  const result = await cdp.run(program, argv, {inputs, outputs: [output]});
  assert.ok(result.outputs[output]?.length, program + ' did not write ' + output + ': ' + result.stdout.slice(-300));
  return result.outputs[output];
}
const analysis = (cdp, output, source, flags) =>
  native(cdp, 'pvoc', ['anal', '1', '/fixture.wav', output, ...flags], {'/fixture.wav': source}, output);
const formants = (cdp, input, bytes, output, spacing) =>
  native(cdp, 'formants', ['get', input, output, spacing], {[input]: bytes}, output);
async function load(page, selector, name, bytes, display) {
  await page.locator(selector).setInputFiles({name, mimeType: 'application/octet-stream', buffer: Buffer.from(bytes)});
  await page.locator(display).getByText(name, {exact: false}).waitFor();
}

exports.sourceFormants = async ({page, scenario, cdp}) => {
  const input = scenario.pvx ? '/fixture.pvx' : '/fixture.ana';
  const frames = await analysis(cdp, input, wav('mono-b.wav'), ['-c128']);
  const bytes = await formants(cdp, input, frames, '/in.for', scenario.pvx ? '-p4' : '-f4');
  await load(page, '#file', 'source.for', bytes, 'body');
  return {'/in.for': bytes};
};

exports.formantReference = async ({page, scenario, cdp, inputPath, inputBytes, wavBytes}) => {
  if (scenario.missing) return {};
  const reference = scenario.referenceFlags ?
    await analysis(cdp, inputPath, wavBytes, scenario.referenceFlags) : inputBytes;
  let bytes = await formants(cdp, inputPath, reference, '/in2.for', '-f4');
  if (scenario.property) {
    // Change only the selected legacy SFIF field to exercise CDP's header compatibility check.
    const [name, hex] = scenario.property;
    bytes = Buffer.from(bytes);
    const token = Buffer.from(name + '\n'), at = bytes.indexOf(token);
    assert.ok(at >= 0);
    bytes.write(hex, at + token.length, 8, 'ascii');
  }
  await load(page, '#formantReference', 'reference.for', bytes, '#sourceModules');
  return {'/in2.for': bytes};
};

exports.analysisReference = async ({page, scenario, cdp, inputPath}) => {
  if (scenario.missing) return {};
  const filename = 'in2.' + inputPath.split('.').at(-1), output = '/' + filename;
  const bytes = await analysis(cdp, output, wav(scenario.reference || 'mono-a.wav'), ['-c128']);
  await load(page, '#lsLoad1', filename, bytes, '#lsList');
  return {[output]: bytes};
};
