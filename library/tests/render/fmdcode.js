const assert = require('node:assert/strict');

module.exports = {
  program: 'fmdcode', wav: 'mono-b.wav',
  list: [
    ...[1, 2, 4, 4, 5, 5, 6, 6, 8, 8, 8, 8].map((channels, layout) => ({
      name: 'Decode layout ' + (layout + 1), parameters: {layout, format: layout === 3 || layout === 6 || layout === 11 ? 1 : 0}, channels
    })),
    {name: 'Keep source container with -w', parameters: {layout: 1, format: 2}, channels: 2, argv: ['-w', '/in.wav', '/out.wav', '2']},
    {name: 'Reject an unsupported channel count', wav: 'stereo.wav', useFixture: true, problem: /requires 3–9, 11 or 16/}
  ],
  async makeSource(cdp, wav, scenario) {
    if (scenario.useFixture) return wav;
    const r = await cdp.run('abfpan2', ['-p31', '/test.wav', '/test.amb', '.15', '1'], {
      inputs: {'/test.wav': wav}, outputs: ['/test.amb']
    });
    return r.outputs['/test.amb'];
  },
  async afterRender(page, scenario) {
    assert.equal(await page.evaluate(() => CDP.page.result.channels), scenario.channels);
  }
};
