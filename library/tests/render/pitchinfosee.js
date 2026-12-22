const assert = require('node:assert/strict');

module.exports = {
  program: 'pitchinfo', wav: 'mono-b.wav', makeSource: require('./pitchinfo-source'), binaryResult: true,
  list: [
    {name: 'Mode 1, scaled visual pitch trace', mode: 1, parameters: {scalefact: 0.001},
      argv: ['see', '1', '/in.wav', '/out.wav', '0.001']},
    {name: 'Mode 2, automatic scaling of native ratios', mode: 2, source: 'transposition', argv: ['see', '2', '/in.wav', '/out.wav']},
    {name: 'Mode 2, native default scaling when given pitch', mode: 2, argv: ['see', '2', '/in.wav', '/out.wav']},
    {name: 'Report non-finite result for all-unity transposition', mode: 2, source: 'unity', argv: ['see', '2', '/in.wav', '/out.wav']}
  ],
  async afterRender(page, scenario) {
    assert.equal(await page.locator('#outAudio').isVisible(), false);
    await page.getByRole('button', {name: 'Download data WAV'}).waitFor();
    if (scenario.source === 'unity') assert.match(await page.locator('#status').textContent(), /non-finite data/);
    else assert.match(await page.locator('#status').textContent(), /4143 data frames/);
  }
};
