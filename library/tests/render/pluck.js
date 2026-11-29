const assert = require('node:assert/strict');
module.exports = {
  program: 'envel', wav: 'mono-b.wav', dataPanel: true,
  list: [{name: 'eight 200-sample cycles, noisy attack', random: true, parameters: {start: 0, wave: 200, cycles: 8, decay: 16},
    argv: ['pluck', '/in.wav', '-f/out.wav', '0', '200', '-a8', '-d16']}],
  async afterRender(page) {
    assert.ok(await page.evaluate(() => CDP.page.result.samples.subarray(0, 1600).some(sample => sample !== 0)));
  }
};
