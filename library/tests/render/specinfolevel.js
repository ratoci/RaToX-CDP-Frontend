const assert = require('node:assert/strict');

module.exports = {
  program: 'specinfo', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, binaryResult: true,
  list: [{name: 'Level data for an analysis file', argv: ['level', '/in.ana', '/out.wav']},
    {name: 'Level data for PVOC-EX', analysisSource: {format: 'pvx', flags: ['-c128']}, argv: ['level', '/in.pvx', '/out.wav']}],
  async afterRender(page) {
    const [download] = await Promise.all([
      page.waitForEvent('download'), page.getByRole('button', {name: 'Download level data WAV'}).click()
    ]);
    assert.equal(download.suggestedFilename(), 'render-src-specinfo-level.wav');
  }
};
