const assert = require('node:assert/strict');

module.exports = {
  program: 'abfpan2', wav: 'mono-b.wav',
  list: [
    {name: 'Horizontal second-order native AMB', channels: 5, argv: ['/in.wav', '/out.amb', '0', '1']},
    {name: 'Periphonic B-format with elevation and gain', channels: 9, parameters: {periphonic: 1, elevation: 45, gain: .5}},
    {name: 'Periphonic channels in plain WAV at default elevation', channels: 9, parameters: {format: 1, periphonic: 1},
      argv: ['-w', '-p', '/in.wav', '/out.wav', '0', '1']},
    {name: 'Reject stereo input', wav: 'stereo.wav', problem: /must be mono/}
  ],
  async direct(cdp, inputs, argv) {
    const path = argv.find(arg => arg.startsWith('/out.'));
    const result = await cdp.run('abfpan2', argv, {inputs, collect: [{prefix: '/out', ext: path.split('.').at(-1)}]});
    return result.outputs[path];
  },
  async afterRender(page, scenario) {
    assert.equal(await page.evaluate(() => CDP.page.result.channels), scenario.channels);
    if (!scenario.parameters?.format) assert.match(await page.locator('#download').getAttribute('data-filename'), /\.amb$/);
  }
};
