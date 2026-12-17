const assert = require('node:assert/strict');
module.exports = {
  program: 'sfprops', wav: 'stereo.wav', textStdout: true,
  list: [
    {name: 'full WAV properties', argv: ['/in.wav'], text: /44100/},
    {name: 'channel count only', parameters: {report: 1}, argv: ['-c', '/in.wav'], text: /^2$/},
    {name: 'duration only', parameters: {report: 2}, argv: ['-d', '/in.wav'], text: /^2\.500000$/},
    {name: 'sample rate only', parameters: {report: 3}, argv: ['-r', '/in.wav'], text: /^44100$/}
  ],
  async afterRender(page, scenario) { assert.match((await page.locator('#textOut').innerText()).trim(), scenario.text); }
};
