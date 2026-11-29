const assert = require('node:assert/strict');
const stereo = '0 0.6 0\n0.03 1 -1\n0.07 0.5 1\n';
module.exports = {
  program: 'tapdelay', wav: 'mono-a.wav', dataPanel: true,
  list: [
    {name: 'stereo taps with a direct row and feedback', parameters: {feedback: .3, tail: .3}, preset: {taps: stereo}, channels: 2, seconds: 2.3,
      argv: ['-f', '/in.wav', '/out.wav', '0.25', '0.3', '0.5', '/taps.txt', '0.3'], tables: {'/taps.txt': stereo}},
    {name: 'two-column taps from a stereo source produce mono', wav: 'stereo.wav', parameters: {feedback: -.2, tail: .2, float: false},
      preset: {taps: '0.12 1\n0.22 0.4\n'}, channels: 1, seconds: 2.7,
      argv: ['/in.wav', '/out.wav', '0.25', '-0.2', '0.5', '/taps.txt', '0.2']},
    {name: 'empty tap file is rejected', preset: {taps: '; no taps\n'}, problem: /at least one delay tap/}
  ],
  async afterRender(page, sc) {
    const result = await page.evaluate(() => {
      const wave = CDP.util.parseWave(CDP.page.result.bytes);
      return {channels: wave.channels, duration: wave.d};
    });
    assert.equal(result.channels, sc.channels);
    assert.ok(Math.abs(result.duration - sc.seconds) < 1 / 44100);
  }
};
