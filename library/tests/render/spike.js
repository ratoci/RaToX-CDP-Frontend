const assert = require('node:assert/strict');
const {automation} = require('./envel-fixtures.cjs');
module.exports = {
  program: 'spike', wav: 'gaps.wav', dataPanel: true,
  async afterRender(page, scenario) {
    if (scenario.parameters.peakForm !== 1) {
      assert.equal(await page.getByLabel('Peak time (peak, 0 s to source duration)', {exact: true}).isVisible(), true);
    }
  },
  list: [
    {name: 'SPIKE-001 single peak uses the native -u flag', parameters: {peak: .5, maxup: .2, maxdown: .2},
      automation: {up: {value: 2}, down: {value: 2}},
      argv: ['spike', '/in.wav', '-f/out.wav', '0.5', '2', '2', '-u0.2', '-d0.2']},
    {name: 'triplet file and slope automation', parameters: {peakForm: 1, normalise: true},
      preset: {triplets: '0 0.4 0.6\n0.6 1.2 1.5\n'}, automation: {up: automation([[0, 5], [1.9, 3]])},
      argv: ['spike', '/in.wav', '-f/out.wav', '/peaks.txt', '/up.txt', '20', '-u0', '-d0', '-n']}
  ]
};
