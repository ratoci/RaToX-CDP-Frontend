const assert = require('node:assert/strict');

module.exports = {
  program: 'pitchinfo', wav: 'mono-b.wav', makeSource: require('./pitchinfo-source'),
  list: [
    {name: 'Convert an interpolated GETPITCH track', argv: ['convert', '/in.wav', '/out.txt', '-d0.25']},
    {name: 'Convert native binary ratios at a different reduction tolerance', source: 'transposition',
      parameters: {I: 0.1}, argv: ['convert', '/in.wav', '/out.txt', '-d0.1']},
    {name: 'Report unpitched windows before conversion', source: 'unpitched', problem: /Input file contains unpitched windows: cannot proceed/}
  ],
  async afterRender(page, scenario) {
    const output = await page.evaluate(() => CDP.page.module('textResult').text);
    const rows = output.trim().split('\n').map(line => line.trim().split(/\s+/).map(Number));
    assert.ok(rows.length > 1 && rows.every(([at, value]) => Number.isFinite(at) && value > 0));
    assert.equal(rows[0][0], 0);
    assert.ok(scenario.source === 'transposition' ? rows[0][1] < 2 : rows[0][1] > 300);
  }
};
