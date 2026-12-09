const assert = require('node:assert/strict');

module.exports = {
  program: 'pitchinfo', wav: 'mono-b.wav', makeSource: require('./pitchinfo-source'), analysisResult: true,
  list: [
    {name: 'Make test-tone analysis', argv: ['hear', '/in.wav', '/out.ana', '-g1']},
    {name: 'Render a pitch track with unpitched frames', source: 'unpitched', random: true,
      parameters: {gain: 0.5}, argv: ['hear', '/in.wav', '/out.ana', '-g0.5']},
    {name: 'Require pitch data for HEAR', source: 'transposition', problem: /Load binary pitch data/}
  ],
  async afterRender(page) {
    const result = await page.evaluate(() => {
      const {frames, bins, ext} = CDP.page.module('textResult').analysis;
      return {frames, bins, ext, filename: document.getElementById('analysisSave').textContent};
    });
    assert.equal(result.ext, 'ana');
    assert.equal(result.bins, 65);
    assert.equal(result.frames, 4143);
    assert.match(result.filename, /pitchinfo-hear\.ana$/);
  }
};
