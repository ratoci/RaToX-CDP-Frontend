// Render scenarios for GRAIN FIND (tests/render.js). Text file compared with a direct run.
const {openIn} = require('./open-in');
module.exports = {
  program: 'grain', wav: 'mono-a.wav', dataPanel: true,
  list: [
    {name: 'default gate', argv: ['find', '/in.wav', '/out.txt', '-l0.3']},
    {name: 'window tracking', parameters: {winsize: .02, minhole: .04}, automation: {gate: {curve: true, points: [[0, .2], [1, .35]]}}, open: true}
  ],
  async afterRender(page, s) {
    if (!s.open) return;
    const text = await page.evaluate(() => CDP.page.module('textResult').text);
    await openIn(page, '.openIn', {sound: 'mono-a.wav', numbers: {'/times.txt': text}, settings: ['blen', 'gate', 'minhole', 'winsize', 'nolast'], reload: true});
  }
};
