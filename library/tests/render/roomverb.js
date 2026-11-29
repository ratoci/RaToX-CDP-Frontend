const assert = require('node:assert/strict');
const early = '0.01 0.8\n0.06 0.4\n';
module.exports = {
  program: 'rmverb', wav: 'stereo.wav', dataPanel: true,
  list: [
    {name: 'medium room with default reflections, stereo', parameters: {trtime: .15}, channels: 2,
      argv: ['-c2', '-f', '/in.wav', '/out.wav', '2', '0.5', '0.4', '0.3', '0', '0', '0.15']},
    {name: 'small room with double damping and zero predelay', parameters: {room: 0, channels: 4, double: true, absorb: 4200, predelayOn: true,
      customEarly: true, trtime: .15}, channels: 4, preset: {early}, tables: {'/early.txt': early},
      argv: ['-c4', '-d', '-e/early.txt', '-f', '-p0', '/in.wav', '/out.wav', '1', '0.5', '0.4', '0.3', '4200', '0', '0.15']},
    {name: 'fully dry mix is valid in ROOMVERB', parameters: {mix: 1, trtime: 0}, channels: 2},
    {name: 'ROOMVERB-001 accepts damping in Hz but rejects zero reverb gain', parameters: {absorb: 3000, rgain: 0}, problem: /rgain.*above 0/}
  ],
  async afterRender(page, sc) {
    assert.equal(await page.evaluate(() => CDP.util.parseWave(CDP.page.result.bytes).channels), sc.channels);
  }
};
