// TRANSIT SIMPLE render scenarios (shared helpers: transit-common.js).
const assert = require('node:assert/strict');
const {scenarios} = require('./transit-common');
const A = (mode, ...p) => ['simple', String(mode), '/in.wav', '/out.mmx', ...p.map(String)];

module.exports = scenarios([
  {name: 'mode 1, the defaults', mode: 1, argv: A(1, 1, 3, 24, 85, 0.9), events: 47},
  {name: 'mode 5 leaving the ring: TRANSIT-001 jump, TRANSIT-002 lines repaired before newmix', mode: 5, parameters: {focus: 3, maxd: 10, steps: 8},
    argv: A(5, 3, 3, 8, 10, 0.9), repaired: 14, summary: /TRANSIT-002: 14 lines/},
  {name: 'mode 5 inside the ring: TRANSIT-001 shown', mode: 5, parameters: {focus: 1, maxd: 1, steps: 8}, argv: A(5, 1, 3, 8, 1, 0.9), repaired: 0, summary: /TRANSIT-001: after the closest point the sound restarts near speaker 7/},
  {name: 'mode 2 leftwards with the longer tail', mode: 2, parameters: {focush: 6.5, dur: 3, steps: 12, maxa: 70, dec: .8, left: true, tail: true, thresh: .3, declim: .97, minlev: .05, maxdur: 6},
    argv: A(2, 6.5, 3, 12, 70, 0.8, '-t0.3', '-d0.97', '-e0.05', '-m6', '-l')},
  {name: 'mode 3 needs a largest angle of 45° or more', mode: 3, parameters: {maxa: 40}, problem: /at least 45°/},
  {name: 'with the longer tail, maxdur must exceed dur (TRANSIT-003)', mode: 1, parameters: {tail: true, maxdur: 3}, problem: /maxdur must be greater than dur/},
  {name: 'dur must be at least twice the source length', mode: 1, parameters: {dur: 2.9}, problem: /dur/}
], {
  // top view: a press near the closest point of mode 3 at speaker 3, then the mode drawings
  'mode 1, the defaults': async page => {
      await page.locator('#trtop').scrollIntoViewIfNeeded();
      const box = await page.locator('#trtop').boundingBox(), R = Math.min(box.width, box.height) * .3;
      await page.mouse.click(box.x + box.width / 2 + R * Math.SQRT1_2, box.y + box.height / 2);
      assert.deepEqual(await page.evaluate(() => [CDP.page.preset().mode, CDP.page.preset().parameters.focus]), [3, 3]);
      await page.click('#trmodes button[data-mode="4"]');
      assert.deepEqual(await page.evaluate(() => [CDP.page.preset().mode, CDP.page.preset().parameters.focush, CDP.page.preset().parameters.maxa]), [4, 3.5, 85]);
      assert.match(await page.evaluate(() => CDP.page.command().argv.join(' ')), /^simple 4 \/in\.wav \/out\.mmx 3\.5 3 24 85 0\.9$/);
    }
});
