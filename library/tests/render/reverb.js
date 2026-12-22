const assert = require('node:assert/strict');
const reflections = '; custom reflections\n0.015 1\n0.035 0.5\n0.050 0.25\n';
const times = '50 56 61 68 72 78\n6 7 9 11\n';
module.exports = {
  program: 'reverb', wav: 'mono-a.wav', dataPanel: true,
  list: [
    {name: 'four-channel float render with native leading flags', parameters: {channels: 4, trtime: .2}, channels: 4,
      argv: ['-c4', '-f', '/in.wav', '/out.wav', '0.5', '0.4', '1.5', '0.5', '0', '0.2']},
    {name: 'custom reflections and ten filter delays with input filters', parameters: {customEarly: true, customTimes: true, lowcut: 80, highcut: 7000, predelay: 25, trtime: .2},
      preset: {times}, paste: {path: '/early.txt', text: reflections, edit: true}, channels: 2,
      tables: {'/early.txt': reflections, '/times.txt': times},
      argv: ['-c2', '-e/early.txt', '-f', '-L80', '-H7000', '-p25', '/in.wav', '/out.wav', '0.5', '0.4', '1.5', '0.5', '0', '0.2', '/times.txt']},
    {name: 'REVERB-001 blocks an incomplete delay-time file', parameters: {customTimes: true},
      preset: {times: '50 60\n'}, problem: /Enter exactly ten/},
    {name: 'REVERB-002 rejects a fully dry mix', parameters: {mix: 1}, problem: /below 1/}
  ],
  async afterRender(page, sc) {
    const result = await page.evaluate(() => {
      const wave = CDP.util.parseWave(CDP.page.result.bytes);
      return {channels: wave.channels, duration: wave.d};
    });
    assert.equal(result.channels, sc.channels);
    assert.ok(Math.abs(result.duration - 2.2) < 1 / 44100);
  }
};
