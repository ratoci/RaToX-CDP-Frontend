const assert = require('node:assert/strict');

module.exports = {
  program: 'formants', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, binaryResult: true, outputFile: '/out.for',
  list: [
    {name: 'Extract linear-frequency formant data', argv: ['get', '/in.ana', '/out.for', '-f4']},
    {name: 'Extract pitchwise formants from PVOC-EX with quick search', analysisSource: {format: 'pvx', flags: ['-c128']},
      parameters: {spacing: 1, bands: 4, quick: true}, argv: ['get', '/in.pvx', '/out.for', '-p4', '-i']}
  ],
  async afterRender(page) {
    assert.match(await page.locator('#resultModules').textContent(), /formant bands/);
    await page.getByRole('button', {name: 'Download formant file'}).waitFor();
  }
};
