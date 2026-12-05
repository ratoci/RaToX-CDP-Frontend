const assert = require('node:assert/strict');
module.exports = {
  program: 'pvoc', wav: 'mono-b.wav',
  list: [
    {name: 'resynthesize standard CDP analysis', analysisSource: {flags: ['-c128']},
      argv: ['synth', '/in.ana', '/out.wav']},
    {name: 'resynthesize PVOC-EX', analysisSource: {format: 'pvx', flags: ['-c128', '-o2']},
      argv: ['synth', '/in.pvx', '-f/out.wav']},
    {name: 'Resynthesize PVOC-EX with float source metadata', wav: 'vox01-low.wav',
      analysisSource: {format: 'pvx', flags: ['-c128']}, argv: ['synth', '/in.pvx', '-f/out.wav']}
  ],
  async afterRender(page) {
    const result = await page.evaluate(() => ({channels: CDP.page.result.channels, rate: CDP.page.result.rate,
      peaks: Math.max(...CDP.page.result.high)}));
    assert.equal(result.channels, 1);
    assert.equal(result.rate, 44100);
    assert.ok(result.peaks > .02);
  }
};
