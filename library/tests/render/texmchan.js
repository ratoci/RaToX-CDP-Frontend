// TEXMCHAN render scenarios. Seeded renders: byte-identical with a direct cdp-wasm run.
const assert = require('node:assert/strict');
const N = '/notedata.txt', F = '#4\n0 1 60 0 0\n0 1 63 0 0\n0 1 67 0 0\n0 1 70 0 0\n';
const IO = ['/in0.wav', '/in1.wav', '/out.wav', N];
module.exports = {
  program: 'texmchan', wavs: ['mono-a.wav', 'mono-b.wav'], dataPanel: true,
  list: [
    {name: 'mode 1: four channels, defaults', mode: 1, channels: 4,
      argv: ['texmchan', '1', ...IO, '10', '0.15', '0.5', '0', '1', '1', '64', '64', '0.2', '0.5', '48', '72', '4', '-a1', '-p2.5', '-s4', '-r1'], tables: {[N]: '60 60\n' + F}},
    {name: 'mode 5: eight channels, fixed positions, cyclic', mode: 5, duration: 5, channels: 8, parameters: {outchans: 8, fixed: true, cyclic: true, permute: true},
      automation: {position: {curve: true, points: [[0, 1], [5, 8]]}, spread: {curve: false, value: .5}},
      tables: {[N]: '60 60\n'}},
    {name: 'position above outchans is refused', mode: 5, automation: {position: {curve: false, value: 6}}, problem: /Largest Position Value/},
    {name: 'fixed positions need more than two channels', mode: 5, parameters: {outchans: 2, fixed: true}, automation: {position: {curve: false, value: 1}, spread: {curve: false, value: 1}}, problem: /FIXED POSITION FLAG/}
  ],
  async afterRender(page, sc) {
    if (!sc.channels) return;
    const ch = await page.evaluate(() => CDP.page.result.channels);
    assert.equal(ch, sc.channels, 'output channel count');
  }
};
