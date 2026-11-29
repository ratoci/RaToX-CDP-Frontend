const assert = require('node:assert/strict');
const modes = ['end time', 'duration', 'source end', 'end time, steep', 'duration, steep', 'source end, steep'];
module.exports = {
  program: 'envel', wav: 'stereo.wav', dataPanel: true,
  list: [
    ...modes.map((name, i) => {
      const mode = i + 1, which = i % 3;
      const tail = which === 0 || mode === 5 ? ['1.25'] : which === 1 ? ['0.75'] : [];
      return {name, mode, parameters: {start: .5, end: 1.25, duration: .75, times: i < 3 ? 0 : 2},
        end: which === 2 ? 2.5 : 1.25,
        argv: ['curtail', String(mode), '/in.wav', '-f/out.wav', '0.5', ...tail,
          ...(i < 3 ? ['1'] : []), '-t0']};
    }),
    {name: 'sample units count interleaved samples', mode: 1, parameters: {start: .5, end: 1.25, times: 1},
      end: 1.25, argv: ['curtail', '1', '/in.wav', '-f/out.wav', '44100', '110250', '1', '-t1']},
    {name: 'reversed fade range blocked', mode: 1, parameters: {start: 1, end: .8}, problem: /sector/}
  ],
  async afterRender(page, sc) {
    assert.ok(Math.abs(await page.evaluate(() => CDP.page.result.d) - sc.end) < .01);
  }
};
