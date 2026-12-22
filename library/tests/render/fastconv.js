const assert = require('node:assert/strict');
const impulse = {file: 'stereo.wav', selector: '#impulseWav', path: '/ir.wav'};
const fir = '1\n0.5\n-0.2\n';
module.exports = {
  program: 'fastconv', simd: false, wav: 'mono-a.wav', dataPanel: true,
  list: [
    {name: 'mono source and stereo impulse', auxWav: impulse, channels: 2,
      argv: ['-a1', '-f', '/in.wav', '/ir.wav', '/out.wav', '0']},
    {name: 'stereo source with a mono text FIR', wav: 'stereo.wav', channels: 2, parameters: {impulseType: 1, dry: .2, gain: .5},
      preset: {impulse: fir}, tables: {'/ir.txt': fir}, argv: ['-a0.5', '-f', '/in.wav', '/ir.txt', '/out.wav', '0.2']},
    {name: 'missing impulse prevents rendering', problem: /Load the impulse response WAV/},
    {name: 'FASTCONV-001 blocks nonnumeric coefficients pasted for rendering', parameters: {impulseType: 1},
      paste: {path: '/ir.txt', text: '1\n; not coefficients\n0.5\n'}, problem: /Enter one finite coeff/}
  ],
  async afterRender(page, sc) {
    assert.equal(await page.evaluate(() => CDP.util.parseWave(CDP.page.result.bytes).channels), sc.channels);
  }
};
