const assert = require('node:assert/strict');

module.exports = {
  program: 'pitchinfo', wav: 'mono-b.wav', makeSource: require('./pitchinfo-source'), textStdout: true,
  list: [
    {name: 'Read pitch statistics', argv: ['info', '/in.wav']},
    {name: 'Expose CDP mean across unpitched frames', source: 'unpitched', argv: ['info', '/in.wav']},
    {name: 'Require pitch data for INFO', source: 'transposition', problem: /Load binary pitch data/},
    {name: 'Require at least one valid pitch', source: 'silent', problem: /No valid pitches found in input data/}
  ],
  async afterRender(page, scenario) {
    const report = await page.evaluate(() => CDP.page.module('textResult').text);
    assert.match(report, /MAX PITCH .*MIDI/);
    const minimum = Number(report.match(/MIN PITCH\s*:\s*([\d.]+)/)?.[1]);
    const mean = Number(report.match(/MEAN PITCH\s*:\s*([\d.]+)/)?.[1]);
    assert.ok(scenario.source === 'unpitched' ? mean < minimum : mean >= minimum);
  }
};
