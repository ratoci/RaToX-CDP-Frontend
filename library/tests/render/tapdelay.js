const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const stereo = '0 0.6 0\n0.03 1 -1\n0.07 0.5 1\n';
// predict: the rendered audio must equal the source convolved with the Heard echoes of the Delay tap editor
// (its JS model of the CDP gain rule, pan law and feedback loop) plus the dry signal, per output channel.
module.exports = {
  program: 'tapdelay', wav: 'mono-a.wav', dataPanel: true,
  list: [
    {name: 'stereo taps with a direct row and feedback', parameters: {feedback: .3, tail: .3}, preset: {taps: stereo}, channels: 2, seconds: 2.3, predict: true,
      argv: ['-f', '/in.wav', '/out.wav', '0.25', '0.3', '0.5', '/taps.txt', '0.3'], tables: {'/taps.txt': stereo}},
    {name: 'two-column taps from a stereo source produce mono', wav: 'stereo.wav', parameters: {feedback: -.2, tail: .2, float: false},
      preset: {taps: '0.12 1\n0.22 0.4\n'}, channels: 1, seconds: 2.7,
      argv: ['/in.wav', '/out.wav', '0.25', '-0.2', '0.5', '/taps.txt', '0.2']},
    {name: 'pan beyond ±1 (distance) matches the heard-echo model', parameters: {tail: .4}, channels: 2, seconds: 2.4, predict: true,
      preset: {taps: '0.05 1 0\n0.12 0.9 2.5\n0.2 0.7 -4\n0.31 0.5 1\n'}},
    {name: 'time-zero tap beyond the speaker with feedback matches the model', parameters: {feedback: .4, tail: .5}, channels: 2, seconds: 2.5, predict: true,
      preset: {taps: '0 0.8 -1.5\n0.07 1 1.5\n0.13 0.6 -1\n'}},
    {name: 'mono taps with negative feedback match the model, with the unscaled mono tail (TAPDELAY-005)', parameters: {feedback: -.5, mix: .2, tail: .3}, channels: 1, seconds: 2.3, predict: true,
      preset: {taps: '0.03 1\n0.08 0.5\n'}},
    {name: 'out-of-order taps are written in time order, a repeated time is ignored by CDP', parameters: {tail: .3}, channels: 2, seconds: 2.3, predict: true,
      preset: {taps: '; pattern\n0.3 0.5 0.5\n0.1 1 0\n0.1 0.5 -2\n'}, tables: {'/taps.txt': '; pattern\n0.1 1 0\n0.1 0.5 -2\n0.3 0.5 0.5\n'}},
    {name: 'every tap at the left speaker or beyond is rejected', preset: {taps: '0.1 1 -1\n0.2 1 -3\n'}, problem: /No delay tap reaches the right channel/},
    {name: 'a gain above 1 is rejected', preset: {taps: '0.1 1.2 0\n'}, problem: /gain \(amp\) must be 0 to 1/},
    {name: 'empty tap file is rejected', preset: {taps: '; no taps\n'}, problem: /Enter at least one delay tap/}
  ],
  async afterRender(page, sc) {
    const source = fs.readFileSync(path.join(__dirname, '..', 'wav', sc.wav || 'mono-a.wav')).toString('base64');
    const result = await page.evaluate(({b64, predict}) => {
      const wave = CDP.util.parseWave(CDP.page.result.bytes, true, true);
      const out = {channels: wave.channels, duration: wave.d};
      if (!predict) return out;
      const src = CDP.util.parseWave(Uint8Array.from(atob(b64), c => c.charCodeAt(0)), false, true), x = src.pcm[0];
      const taps = CDP.page.module('taps'), m = taps.model(), e = taps.echoes(m, wave.d + 1);
      let worst = 0, peak = 0;
      for (let c = 0; c < wave.channels; c++) {
        const y = wave.pcm[c], p = new Float64Array(y.length);
        for (const [t, g] of e.chans[c]) { const D = Math.round(t * m.rate); for (let n = D; n < y.length && n - D < x.length; n++) p[n] += g * x[n - D]; }
        if (m.mixInput) for (let n = 0; n < x.length && n < y.length; n++) p[n] += m.dry * x[n];
        if (m.tailUnscaled) for (let n = x.length; n < y.length; n++) p[n] /= m.G;   // TAPDELAY-005
        for (let n = 0; n < y.length; n++) { worst = Math.max(worst, Math.abs(p[n] - y[n])); peak = Math.max(peak, Math.abs(y[n])); }
      }
      return {...out, worst, peak};
    }, {b64: source, predict: !!sc.predict});
    assert.equal(result.channels, sc.channels);
    assert.ok(Math.abs(result.duration - sc.seconds) < 1 / 44100);
    if (sc.predict) assert.ok(result.peak > 0 && result.worst < 2e-4 * result.peak, 'heard-echo model differs from the render by ' + result.worst + ' (peak ' + result.peak + ')');
  }
};
