const assert = require('node:assert/strict');
module.exports = {
  program: 'envnu', wav: 'stereo.wav', dataPanel: true,
  list: [
    {name: 'truncates to the authored endpoint', parameters: {start: .15, end: .75}, end: .75,
      argv: ['expdecay', '/in.wav', '-f/out.wav', '0.15', '0.75']},
    {name: 'an end past EOF decays through the last frame', parameters: {start: .15, end: 50}, end: 2.5,
      argv: ['expdecay', '/in.wav', '-f/out.wav', '0.15', '50']},
    {name: 'EXPDECAY-001 uses the file end for zero', parameters: {start: .15, end: 0}, end: 2.5,
      argv: ['expdecay', '/in.wav', '-f/out.wav', '0.15', '0']},
    {name: 'inverted interval is rejected', parameters: {start: .2, end: .1}, problem: /must be after the start/}
  ],
  async afterRender(page, sc) {
    const info = await page.evaluate(() => {
      const {channels, d} = CDP.util.parseWave(CDP.page.result.bytes);
      return {channels, d};
    });
    assert.equal(info.channels, 2);
    assert.equal(info.d, sc.end);
  }
};
