const assert = require('node:assert/strict');
const formats = [[0, 3], [1, 4], [2, 4], [3, 4], [4, 6], [5, 2], [6, 5], [7, 8], [8, 8], [9, 7]];
module.exports = {
  program: 'interlx', wavs: ['mono-a.wav', 'mono-b.wav'],
  list: [
    ...formats.map(([format, channels]) => ({name: 'format ' + format + ' with ' + channels + ' channels', parameters: {format},
      preset: {silence: [channels - 2, 0]}, channels, argv: ['-t' + format, '/out.wav', '/in0.wav', ...Array(channels - 2).fill('0'), '/in1.wav']})),
    {name: 'stereo with a silent stereo slot', wavs: ['stereo.wav'], preset: {silence: [1]}, channels: 4, argv: ['-t0', '/out.wav', '/in0.wav', '0']},
    {name: 'require two entries', wavs: ['mono-a.wav'], problem: /at least two infiles/},
    {name: 'reject too many entries', preset: {silence: [15, 0]}, problem: /16 inputs/},
    {name: 'reject fractional silence entries', preset: {silence: [0.5, 0]}, problem: /whole numbers/},
    ...formats.filter(([format]) => [2, 3, 4, 6, 7, 8, 9].includes(format)).map(([format, channels]) => ({
      name: 'reject wrong channel count for format ' + format, parameters: {format},
      preset: {silence: [channels === 4 ? 1 : 0, 0]}, problem: new RegExp('Format ' + format + ' accepts')
    }))
  ],
  async afterRender(page, scenario) {
    const channels = await page.evaluate(() => CDP.page.result.channels);
    assert.equal(channels, scenario.channels);
    if (scenario.preset.silence[0]) {
      const silent = await page.evaluate(({stereo, count}) => {
        const width = stereo ? 2 : 1;
        return CDP.page.result.pcm.slice(width, width * (1 + count)).every(channel => channel.every(value => value === 0));
      }, {stereo: !!scenario.wavs, count: scenario.preset.silence[0]});
      assert.ok(silent);
    }
  }
};
