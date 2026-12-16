const assert = require('node:assert/strict');
module.exports = {
  program: 'chorder', wav: 'stereo.wav',
  list: [
    {name: 'swap, silence and duplicate', preset: {orderstring: 'ba0b'}, argv: ['/in.wav', '/out.wav', 'ba0b']},
    {name: 'default to source order', argv: ['/in.wav', '/out.wav', 'ab']},
    {name: 'reject a channel outside the input', preset: {orderstring: 'ac'}, problem: /non-existent channels/},
    {name: 'reject uppercase channel letters', preset: {orderstring: 'Ab'}, problem: /illegal character/},
    {name: 'reject more than 26 output channels', preset: {orderstring: 'a'.repeat(27)}, problem: /order string too long/}
  ],
  async afterRender(page, scenario) {
    const order = scenario.argv.at(-1);
    const result = await page.evaluate(() => {
      const {channels, pcm} = CDP.page.result;
      return {channels, silent: pcm[2]?.every(value => value === 0), duplicate: pcm[3]?.every((value, i) => value === pcm[0][i])};
    });
    assert.equal(result.channels, order.length);
    if (order === 'ba0b') assert.ok(result.silent && result.duplicate);
  }
};
