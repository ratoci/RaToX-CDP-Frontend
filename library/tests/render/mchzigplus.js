// MCHZIG+ render scenarios: both modes with the plain page's checks, plus the Zigzag ribbon: the MCHZIG-003 warning
// (seed without -a), "Draw a zigzag" then "Use it in mode 2" must give a time file CDP renders, and dragging a mode 2
// corner must rewrite the time file.
const assert = require('node:assert/strict');
const route = '0\n0.8\n0.25\n1.6\n';
const rerender = async page => {
  await page.evaluate(() => { window.__prev = CDP.page.result; }); await page.click('#render');
  await page.waitForFunction(() => (CDP.page.result && CDP.page.result !== window.__prev) || document.getElementById('status').textContent.match(/error|CDP:/i), null, {timeout: 60000});
  assert.notEqual(await page.evaluate(() => CDP.page.result === window.__prev), true, 'render after the edit: ' + await page.textContent('#status'));
};
module.exports = {program: 'mchzig', wav: 'mono-a.wav', dataPanel: true, list: [
  {name: 'mode 1, seed without -a: MCHZIG-003 warning; draw a zigzag and use it in mode 2', mode: 1, channels: 5, random: true, randomLength: true,
    parameters: {outchans: 5, minzig: .15, maxzig: .5, seed: 1, dur: 3}, check: 'draw'},
  {name: 'mode 1 with -a and seed: no warning', mode: 1, channels: 6, random: true, randomLength: true, parameters: {outchans: 6, minzig: .15, maxzig: .5, seed: 4, avoid: true}, check: 'nowarn'},
  {name: 'mode 2, drag a corner of the time file', mode: 2, channels: 5, parameters: {outchans: 5}, preset: {timefile: route}, check: 'corner'}
], async afterRender(page, s) {
  assert.equal(await page.evaluate(() => CDP.page.result.channels), s.channels, 'output channel count');
  assert.equal(await page.evaluate(() => CDP.page.module('mchzigRibbon').measured.rms.length), s.channels, 'measured channels');
  const warn = await page.textContent('#zigStatus');
  if (s.check === 'nowarn') assert.doesNotMatch(warn, /CDP reads the seed only/);
  if (s.check === 'draw') {
    assert.match(warn, /CDP reads the seed only/);
    await page.click('#zigDraw'); await page.click('#zigUse');
    assert.equal(await page.evaluate(() => CDP.page.mode), 2, 'moved to mode 2');
    const lines = (await page.evaluate(() => CDP.page.module('timefile').text())).trim().split('\n').map(Number);
    assert.ok(lines.length >= 3 && lines[0] === 0, 'time file from the drawn zigzag: ' + lines.join(' '));
    await rerender(page);
  }
  if (s.check === 'corner') {
    const g = await page.evaluate(() => { const c = document.getElementById('zigRibbon'); c.scrollIntoView({block: 'center'}); const r = c.getBoundingClientRect(); return {x: r.left, y: r.top, h: r.height, g: JSON.parse(c.dataset.geom)}; });
    const [X, Y] = g.g.corners[1];   // 0.8 s: drag it down to about 0.6 s
    const target = g.h - g.g.B - .6 / g.g.D * (g.h - g.g.B - 10);
    await page.mouse.move(g.x + X, g.y + Y); await page.mouse.down(); await page.mouse.move(g.x + X, g.y + target, {steps: 4}); await page.mouse.up();
    const lines = (await page.evaluate(() => CDP.page.module('timefile').text())).trim().split('\n').map(Number);
    assert.ok(Math.abs(lines[1] - .6) < .02 && lines.length === 4, 'corner moved: ' + lines.join(' '));
    await rerender(page);
  }
}};
