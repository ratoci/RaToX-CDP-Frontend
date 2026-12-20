// FRACTURE+ render scenarios: the plain page's render checks plus the Envelope shards view: card edits must write a valid
// ETAB file in the text panel (and the render must accept it), the stream spokes must follow new/fracture.c, and after the
// render the measured speaker levels must be present (mode 1, as many streams as channels: every speaker sounds).
const assert = require('node:assert/strict');
module.exports = {program: 'fracture', wav: 'mono-a.wav', dataPanel: true, list: [
  {name: 'mode 1, add and edit a card, render again', mode: 1, parameters: {chns: 4, strms: 4, seed: 17}, automation: {pulse: {value: .25}}, channels: 4, check: 'cards'},
  {name: 'mode 1, linear array, 16 streams on 6 channels', mode: 1, parameters: {chns: 6, strms: 16, seed: 3, linear: true}, automation: {pulse: {value: .3}}, channels: 6, check: 'linear'},
  {name: 'mode 2 with a moving front', mode: 2, parameters: {chns: 8, strms: 8, seed: 5, cntre: 3}, automation: {pulse: {value: .25}, frnt: {curve: true, points: [[0, 1.5], [2, -.5]]}}, channels: 8},
  {name: 'front reversal refused', mode: 2, automation: {frnt: {curve: true, points: [[0, 0], [1, 1]]}}, problem: /Front value must move/}
], async afterRender(page, s) {
  assert.equal(await page.evaluate(() => CDP.page.result.channels), s.channels, 'output channel count');
  const [streams, measured] = await page.evaluate(() => { const m = CDP.page.module('fractureShards'); return [m.streams(), m.measured]; });
  if (s.check === 'linear') assert.deepEqual(streams.map(p => Math.round(p * 1000) / 1000), Array.from({length: 16}, (_, k) => Math.round(5 * k / 15 * 1000) / 1000), 'linear stream positions');
  assert.equal(measured.length, s.channels, 'measured levels per speaker');
  if (s.check !== 'cards') return;
  assert.ok(measured.every(v => v > 0), 'every speaker sounds (4 streams on 4 channels)');
  const geom = id => page.evaluate(id => { const c = document.getElementById(id); c.scrollIntoView({block: 'center'}); const r = c.getBoundingClientRect(); return {x: r.left, y: r.top, w: r.width, h: r.height, g: JSON.parse(c.dataset.geom)}; }, id);
  // add a card at 40 % of the ruler, then drag its peak point (the only point at 1) left: it must stay at level 1
  let c = await geom('frCards');
  await page.mouse.dblclick(c.x + c.g.L + (c.w - c.g.L - c.g.Rm) * .4, c.y + 30);
  let rows = await page.evaluate(() => CDP.page.module('fractureShards').rows);
  assert.equal(rows.length, 2, 'card added');
  const e = await geom('frEnv'), peak = rows[1].findIndex((v, i) => i % 2 === 0 && i > 0 && v === 1) - 1, t = rows[1][peak];
  await page.mouse.move(e.x + e.g.x0 + t * e.g.w, e.y + e.g.y0); await page.mouse.down();
  await page.mouse.move(e.x + e.g.x0 + (t - .1) * e.g.w, e.y + e.g.y0 + e.g.h * .5, {steps: 4}); await page.mouse.up();
  rows = await page.evaluate(() => CDP.page.module('fractureShards').rows);
  assert.ok(Math.abs(rows[1][peak] - (t - .1)) < .02 && rows[1][peak + 1] === 1, 'peak moved in time, stays at 1: ' + rows[1].join(' '));
  const text = await page.evaluate(() => CDP.page.module('etab').text());
  assert.equal(text.trim().split('\n').length, 2, 'ETAB panel has two lines');
  // CDP accepts the edited file: render again
  await page.evaluate(() => { window.__prev = CDP.page.result; }); await page.click('#render');
  await page.waitForFunction(() => CDP.page.result && CDP.page.result !== window.__prev, null, {timeout: 60000});
  assert.equal(await page.textContent('#stderr').then(t => /ERROR/i.test(t)), false, 'no CDP error');
}};
