const assert = require('node:assert/strict');

// Keep the PCM16 fixture's original sample type while changing its level.
function scaleFixture(wav, gain) {
  const result = Buffer.from(wav);
  for (let at = 12; at + 8 <= result.length;) {
    const size = result.readUInt32LE(at + 4), start = at + 8;
    if (result.toString('ascii', at, at + 4) === 'data') {
      for (let p = start; p < start + size; p += 2) {
        result.writeInt16LE(Math.round(result.readInt16LE(p) * gain), p);
      }
      return result;
    }
    at = start + size + (size & 1);
  }
  throw Error('Missing PCM data in the SPEC test fixture');
}

module.exports = async function analysisSources({page, scenario, cdp, inputPath, inputBytes, wavBytes}) {
  const sources = {};
  const format = inputPath.split('.').at(-1);
  for (let i = 0; i < (scenario.additional ?? 1); i++) {
    const path = '/in' + (i + 2) + '.' + format;
    const gain = i === 0 ? (scenario.noiseLevel ?? 0.5) : 1;
    const made = scenario.cutReference
      ? await cdp.run('spec', ['cut', inputPath, path, '.1', '.4'],
        {inputs: {[inputPath]: inputBytes}, outputs: [path]})
      : await cdp.run('pvoc', ['anal', '1', '/fixture.wav', path, scenario.fft ?? '-c128'],
        {inputs: {'/fixture.wav': scaleFixture(wavBytes, gain)}, outputs: [path]});
    const bytes = made.outputs[path];
    assert.ok(bytes?.length, 'CDP did not produce the fixture ' + path);
    const input = scenario.addSlots && i > 0 ? '#lsAdd' : '#lsLoad' + (i + 1);
    const name = path.slice(1);
    await page.locator(input).setInputFiles({name, mimeType: 'application/octet-stream', buffer: Buffer.from(bytes)});
    await page.locator('#lsList').getByText(name, {exact: false}).waitFor();
    sources[path] = bytes;
  }
  return sources;
};
