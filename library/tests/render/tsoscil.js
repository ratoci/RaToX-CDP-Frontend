const assert = require('node:assert/strict');
module.exports = {
  program: 'ts', generator: true,
  afterRender: async (page, scenario) => {
    const samples = await page.evaluate(() => CDP.page.result.samples.length);
    if (scenario.frames) assert.equal(samples, scenario.frames);
    else assert(samples > 1000);
  },
  list: [{name: 'time-series oscillator', argv: ['oscil', '/series.txt', '/out.wav', '11', '-d2']},
    {name: 'linear interpolation and varying slowdown', duration: 1,
      automation: {downsample: {curve: true, points: [[0, 9], [1, 11]]}}},
    {name: 'native cubic fault writes a single frame', parameters: {cubic: true}, frames: 1},
    {name: 'cubic looping is blocked', parameters: {cubic: true, force: true},
      problem: 'CDP fault TSOSCIL-001: cubic interpolation with forced looping can overrun the engine buffer. Turn off cubic interpolation or looping.'}]
};
