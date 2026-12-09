const assert = require('node:assert/strict');

module.exports = {
  program: 'spec', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  list: [
    {name: 'Use native binary pitch data', argv: ['bare', '/in.ana', '/pitch.wav', '/out.ana']},
    {name: 'Reduce body in PVOC-EX', analysisSource: {format: 'pvx', flags: ['-c128']},
      parameters: {lessBody: true}, argv: ['bare', '/in.pvx', '/pitch.wav', '/out.pvx', '-x']},
    {name: 'Require the pitch file', missingPitch: true, problem: /Load binary pitch data/}
  ],
  async prepareInputs({page, scenario, cdp, inputPath, inputBytes}) {
    if (scenario.missingPitch) return {};
    const pitchPath = '/pitch.wav';
    const result = await cdp.run('repitch', ['getpitch', '1', inputPath, '/tracked.ana', '/pitch', '-z'],
      {inputs: {[inputPath]: inputBytes}, outputs: [pitchPath]});
    const bytes = result.outputs[pitchPath];
    assert.ok(bytes?.length, 'GETPITCH did not produce the binary pitch fixture');
    await page.locator('#specPitchFile').setInputFiles({
      name: 'pitch.wav', mimeType: 'application/octet-stream', buffer: Buffer.from(bytes)
    });
    await page.locator('#sourceModules [role="status"]').getByText('pitch.wav', {exact: true}).waitFor();
    return {[pitchPath]: bytes};
  }
};
