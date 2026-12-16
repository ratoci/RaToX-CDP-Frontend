const assert = require('node:assert/strict');
module.exports = {
  program: 'channelx', wav: 'stereo.wav', numberedWavs: true, collectPrefix: '/in_c',
  list: [
    {name: 'extract both source channels', argv: ['/in.wav', '1', '2'], fileCount: 2},
    {name: 'extract only channel two with a basename', parameters: {channel1: false}, preset: {basename: 'parts'},
      argv: ['-oparts.wav', '/in.wav', '2'], collectPrefix: '/parts_c', fileCount: 1},
    {name: 'require a selected channel', parameters: {channel1: false, channel2: false}, problem: /must extract at least one channel/},
    {name: 'reject a basename with a path', preset: {basename: '../parts'}, problem: /Enter a WAV basename/}
  ],
  async afterRender(page) {
    const channels = await page.evaluate(() => CDP.page.module('numberedWavs').files().map(file => CDP.util.parseWave(file.bytes).channels));
    assert.ok(channels.length && channels.every(count => count === 1));
  }
};
