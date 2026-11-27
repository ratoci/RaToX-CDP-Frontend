const assert = require('node:assert/strict');
const {pitchWindows} = require('../pitch-windows');
const notes = [[0, 440], [.219, 550], [.431, 660]];
module.exports = {
  program: 'synth', generator: true,
  compareAudio(a, b) { return a.length === b.length && a.some(v => v) && b.some(v => v); },
  afterRender: async (page, scenario) => {
    assert.equal(await page.evaluate(() => CDP.page.result.channels), 2);
    if (!scenario.timeline?.pitchRoll) return;
    const text = await page.evaluate(() => CDP.page.command().tables['/frq.txt']);
    const rows = text.trim().split('\n').map(row => row.split(' ').map(Number));
    const points = scenario.automation.frq.points;
    const hop = Math.fround(128 / scenario.parameters.sr);
    for (let time = 0; time < scenario.duration; time = Math.fround(time + hop)) {
      const index = rows.findIndex(([t]) => t > time);
      const [start, low] = rows[index - 1], [end, high] = rows[index];
      const value = low + (high - low) * (time - start) / (end - start);
      assert.equal(value, points.findLast(([t]) => t <= time)[1], 'held frequency at analysis time ' + time);
    }
  },
  list: [
    {name: 'spectral band', duration: .2, argv: ['spectra', '/out.wav', '0.2', '440', '100', '0.8', '0.2', '0.4', '44100']},
    {name: 'ratio spread and centre-frequency curve', duration: .25, parameters: {ratio: true, sr: 48000},
      automation: {frq: {curve: true, points: [[0, 440], [.25, 660]]}, spread: {value: 1.2}},
      tables: {'/frq.txt': '0 440\n0.25 660\n'}},
    {name: 'three held centre frequencies without a source WAV', duration: .65, parameters: {sr: 48000},
      timeline: {pitchRoll: true}, automation: {frq: {curve: true, points: notes}, spread: {value: 0}, timevar: {value: 0}},
      argv: ['spectra', '/out.wav', '0.65', '/frq.txt', '0', '0.8', '0.2', '0', '48000'],
      pitchWindows: pitchWindows(notes, .65)}
  ]
};
