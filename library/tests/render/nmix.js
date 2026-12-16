const assert = require('node:assert/strict');
const second = file => ({file, path: '/in2.wav', selector: '#lsLoad1'});
module.exports = {
  program: 'nmix', wav: 'stereo.wav',
  list: [
    {name: 'mix matched stereo sources', auxWav: second('stereo.wav'), argv: ['/in.wav', '/in2.wav', '/out.wav'], bits: 16},
    {name: 'mix to float with a timed offset', auxWav: second('stereo.wav'), parameters: {float: true, offset: 0.1},
      argv: ['-f', '-o0.1', '/in.wav', '/in2.wav', '/out.wav'], bits: 32, seconds: 2.6},
    {name: 'apply TPDF dither to 16-bit output', auxWav: second('stereo.wav'), parameters: {dither: true},
      argv: ['-d', '/in.wav', '/in2.wav', '/out.wav'], random: true, bits: 16},
    {name: 'reject unequal channel counts', auxWav: second('mono-a.wav'), problem: /same number of channels/}
  ],
  async afterRender(page, scenario) {
    const result = await page.evaluate(() => ({channels: CDP.page.result.channels, bits: CDP.page.result.bits, seconds: CDP.page.result.d}));
    assert.deepEqual(result, {channels: 2, bits: scenario.bits, seconds: scenario.seconds ?? 2.5});
  }
};
