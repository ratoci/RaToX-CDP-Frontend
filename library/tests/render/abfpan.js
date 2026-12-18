const assert = require('node:assert/strict');

module.exports = {
  program: 'abfpan', wav: 'mono-b.wav',
  list: [
    {name: 'Orbit in the decoded quad format', channels: 4, argv: ['/in.wav', '/out.wav', '0', '1']},
    {name: 'Fixed front position in quad WAVEX', channels: 4, parameters: {format: 1, endpos: 0}},
    {name: 'Three-channel native AMB, anticlockwise', channels: 3, parameters: {format: 2, outchannels: 0, endpos: -1},
      argv: ['-b', '-o3', '/in.wav', '/out.amb', '0', '-1']},
    {name: 'Four-channel native AMB', channels: 4, parameters: {format: 2}},
    {name: 'Reject stereo input', wav: 'stereo.wav', problem: /must be mono/}
  ],
  async direct(cdp, inputs, argv) {
    const path = argv.find(arg => arg.startsWith('/out.'));
    const result = await cdp.run('abfpan', argv, {inputs, collect: [{prefix: '/out', ext: path.split('.').at(-1)}]});
    return result.outputs[path];
  },
  async afterRender(page, scenario) {
    assert.equal(await page.evaluate(() => CDP.page.result.channels), scenario.channels);
    if (scenario.parameters?.format === 2) assert.match(await page.locator('#download').getAttribute('data-filename'), /\.amb$/);
  }
};
