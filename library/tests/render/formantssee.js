const assert = require('node:assert/strict');

module.exports = {
  program: 'formants', generator: true, binaryResult: true,
  prepareInputs: require('./formants-fixtures').sourceFormants,
  list: [
    {name: 'Show the pseudo-waveform from a binary formant file', argv: ['see', '/in.for', '/out.wav']},
    {name: 'Show the band centres printed by CDP', pvx: true, parameters: {verbose: true}, argv: ['see', '/in.for', '/out.wav', '-v']}
  ],
  async afterRender(page, scenario) {
    assert.equal(await page.locator('#outAudio').isVisible(), false);
    await page.getByRole('button', {name: 'Download data WAV'}).waitFor();
    if (scenario.pvx) assert.match(await page.locator('#resultModules').textContent(), /Formant envelope frequency band centres/);
  }
};
