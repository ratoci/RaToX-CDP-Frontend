const assert = require('node:assert/strict');

module.exports = {
  program: 'pitchinfo', wav: 'mono-b.wav', makeSource: require('./pitchinfo-source'), textStdout: true,
  list: [
    {name: 'No unpitched windows after REPITCH INTERP', argv: ['zeros', '/in.wav'], contains: false},
    {name: 'Unpitched windows retained by GETPITCH', source: 'unpitched', argv: ['zeros', '/in.wav'], contains: true},
    {name: 'Require pitch data for ZEROS', source: 'transposition', problem: /Load binary pitch data/},
    {name: 'Require at least one valid pitch', source: 'silent', problem: /No valid pitches found in input data/}
  ],
  async afterRender(page, scenario) {
    const report = await page.evaluate(() => CDP.page.module('textResult').text);
    assert.ok(report.includes(scenario.contains ? 'File contains unpitched windows.' : 'File does NOT contain unpitched windows.'));
  }
};
