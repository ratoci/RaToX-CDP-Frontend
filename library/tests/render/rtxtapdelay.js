const assert = require('node:assert/strict');
const base = require('./tapdelay.js');
// RTX TAPDELAY: every scenario renders through CDP and is checked against the Heard echoes model (predict), and the
// model's heard level of each tap must equal its written gain times the pan law (the page's promise).
const many = '0.05 1 0\n0.1 0.8 -0.5\n0.15 0.6 0.5\n0.2 1 -1\n0.25 0.4 1\n0.3 0.9 2\n0.35 0.3 -3\n0.4 1 0\n';
module.exports = {
  program: 'tapdelay', wav: 'mono-a.wav', dataPanel: true,
  list: [
    {name: 'one tap at gain 1, centre, is heard at the pan law (−3 dB per channel)', parameters: {tail: .3}, channels: 2, seconds: 2.3, predict: true,
      preset: {taps: '0.1 1 0\n'}},
    {name: 'eight taps keep their written levels, with dry 0.5 and feedback', parameters: {dry: .5, feedback: .3, tail: .5}, channels: 2, seconds: 2.5, predict: true,
      preset: {taps: many}},
    {name: 'taps all at the left speaker or beyond get a silent carrier tap (TAPDELAY-002)', parameters: {tail: .3}, channels: 2, seconds: 2.3, predict: true,
      preset: {taps: '0.1 1 -1\n0.2 0.5 -3\n'}, tables: {'/taps.txt': '0.1 1 -1\n0.2 0.5 -3\n0.201 0.000001 0\n'}},
    {name: 'a time-zero tap sets the direct sound at its own gain', parameters: {feedback: -.4, tail: .3}, channels: 2, seconds: 2.3, predict: true,
      preset: {taps: '0 0.7 -0.5\n0.12 1 1\n0.2 0.5 0\n'}},
    {name: 'a two-column file is written with pan 0, so the output is stereo (TAPDELAY-004, -005)', wav: 'stereo.wav', parameters: {tail: .2}, channels: 2, seconds: 2.7,
      preset: {taps: '0.12 1\n0.22 0.4\n'}, tables: {'/taps.txt': '0.12 1 0\n0.22 0.4 0\n'}},
    {name: 'a gain above 1 is rejected', preset: {taps: '0.1 1.2 0\n'}, problem: /gain \(amp\) must be 0 to 1/}
  ],
  async afterRender(page, sc) {
    await base.afterRender(page, sc);
    const r = await page.evaluate(() => {
      const t = CDP.page.module('taps'), m = t.model();
      let worst = 0;
      for (const q of m.list) if (!q.r.extra) q.heard.forEach((g, c) => { worst = Math.max(worst, Math.abs(g - q.r.a * t.pancalc(q.r.p)[c])); });
      return {worst, dry: m.dry, mixInput: m.mixInput, want: CDP.page.state.dry};
    });
    assert.ok(r.worst < 1e-6, 'heard level differs from the written gain by ' + r.worst);
    if (r.mixInput) assert.ok(Math.abs(r.dry - r.want) < 1e-6, 'dry level ' + r.dry + ', expected ' + r.want);
  }
};
