const assert = require('node:assert/strict');
module.exports = {
  program: 'synth', generator: true,
  compareAudio(a, b) { return a.length === b.length && a.some(v => v) && b.some(v => v); },
  afterRender: async page => assert.equal(await page.evaluate(() => CDP.page.result.channels), 2),
  list: [
    {name: 'spectral band', duration: .2, argv: ['spectra', '/out.wav', '0.2', '440', '100', '0.8', '0.2', '0.4', '44100']},
    {name: 'ratio spread and centre-frequency curve', duration: .25, parameters: {ratio: true, sr: 48000},
      automation: {frq: {curve: true, points: [[0, 440], [.25, 660]]}, spread: {value: 1.2}},
      tables: {'/frq.txt': '0 440\n0.25 660\n'}}
  ]
};
