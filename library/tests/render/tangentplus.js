// TANGENT+ render scenarios: the four TANGENT programs on one page (?program=…), with the plain pages' checks
// (tangent-common.js: command, CDP's mixfile, ZIP) plus the Fly-by view: the page's model of tangent.c must give
// CDP's mixfile exactly, and the view's clicks and drags must set the native parameters.
const assert = require('node:assert/strict');
const common = require('./tangent-common');
const aux = {selector: '#lsLoad1', file: 'mono-b.wav', path: '/in2.wav'}, two = ['render-src.wav', 'mono-b.wav'];
const base = common.scenarios([
  {name: 'onefile, angular path with jitter curve, click speaker 3 for the focus', query: '?program=onefile', mode: 1, zipWavs: ['render-src.wav'],
    automation: {jitter: {curve: true, points: [[0, 0], [3, .1]]}}, check: 'focus'},
  {name: 'onefile, skewed path receding left, drag the skew divider', query: '?program=onefile', mode: 2, zipWavs: ['render-src.wav'],
    parameters: {skew: .25, recede: true, left: true, foc: 5}, check: 'skew'},
  {name: 'onefile, drag the far end for maxangle, click the arrow', query: '?program=onefile', mode: 1, zipWavs: ['render-src.wav'], parameters: {slow: .3}, check: 'maxangle'},
  {name: 'twofiles approaching (TANGENT-003 shown)', query: '?program=twofiles', mode: 1, auxWav: aux, zipWavs: two, parameters: {bal: .7}, check: 'tangent003'},
  {name: 'twofiles skewed, receding', query: '?program=twofiles', mode: 2, auxWav: aux, zipWavs: two, parameters: {skew: .4, recede: true, jitter: .3}},
  {name: 'list, angular path', query: '?program=list', mode: 1, auxWav: aux, zipWavs: two, listFile: 'render-src.wav\nmono-b.wav\n'},
  {name: 'sequence, skewed path', query: '?program=sequence', mode: 2, auxWav: aux, zipWavs: two, parameters: {skew: .5}},
  {name: 'TANGENT-004 refused: no step between the first two speakers', query: '?program=onefile', mode: 2, parameters: {steps: 2, skew: .92}, problem: /no step lies between/}
]);

async function afterRender(page, sc) {
  await base.afterRender(page, sc);
  const shown = (await page.textContent('#textOut')).trim().split('\n');
  const model = (await page.evaluate(() => TANGENT_MODEL.mixfile(CDP.page.module('tangentFlyby').model.events))).trim().split('\n');
  assert.equal(model.length, shown.length, 'model line count');
  shown.forEach((line, i) => {
    const a = line.split(' '), b = model[i].split(' ');
    assert.ok(a.length === b.length && a.every((x, k) => isNaN(x) ? x === b[k] : Math.abs(x - b[k]) <= 2e-6), 'model line ' + i + ': ' + line + ' | ' + model[i]);
  });
  const geom = async id => page.evaluate(id => { const c = document.getElementById(id); c.scrollIntoView({block: 'center'}); const r = c.getBoundingClientRect(); return {x: r.left, y: r.top, w: r.width, h: r.height, g: JSON.parse(c.dataset.geom)}; }, id);
  const state = id => page.evaluate(id => CDP.page.preset().parameters[id], id);
  if (sc.check === 'focus') {
    const r = await geom('tanRing'), a = 2 / 8 * 2 * Math.PI;   // speaker 3
    await page.mouse.click(r.x + r.g.cx + r.g.R * Math.sin(a), r.y + r.g.cy - r.g.R * Math.cos(a));
    assert.equal(await state('foc'), 3, 'click on speaker 3 sets -f 3');
  }
  if (sc.check === 'skew') {
    const r = await geom('tanStrip'), d = r.g.divider;
    await page.mouse.click(r.x + d.x0 + (d.x1 - d.x0) * .6, r.y + (d.y0 + d.y1) / 2);   // 60 % across = skew 0.4
    assert.ok(Math.abs(await state('skew') - .4) < .01, 'skew divider: ' + await state('skew'));
  }
  if (sc.check === 'maxangle') {
    const r = await geom('tanRing'), h = r.g.handle, f = 0;   // focus speaker 1 at the top; 110° clockwise from it
    await page.mouse.move(r.x + h[0], r.y + h[1]); await page.mouse.down();
    const a = (110 * Math.PI / 180) + f; await page.mouse.move(r.x + r.g.cx + r.g.R * Math.sin(a), r.y + r.g.cy - r.g.R * Math.cos(a), {steps: 4}); await page.mouse.up();
    assert.equal(await state('maxangle'), 110, 'maxangle after drag');
    const r2 = await geom('tanRing');
    await page.mouse.click(r2.x + r2.g.arrow[0], r2.y + r2.g.arrow[1]);
    assert.equal(await state('recede'), true, 'click on the arrow sets -r');
  }
  if (sc.check === 'tangent003') assert.match(await page.textContent('#tanStatus'), /When approaching, CDP/);
}

module.exports = {...base, afterRender};
