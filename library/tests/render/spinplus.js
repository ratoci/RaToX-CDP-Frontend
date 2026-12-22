// SPIN+ render scenarios: SPIN STEREO and SPIN QUAD on one page (?program=…), with the plain pages' checks (output
// channel count, CDP's refusals) plus the Turntable view: the page's model of spin.c must give the render's length,
// the SPIN-00N flags must appear where they apply, and turning the turntable in draw mode must write the RATE curve.
const assert = require('node:assert/strict');
const second = {selector: '#lsLoad1', file: 'stereo.wav', path: '/in2.wav'};
const stereo = '?program=stereo', quad = '?program=quad';
module.exports = {program: 'spin', wav: 'stereo.wav', dataPanel: true, list: [
  {name: 'stereo rotation with Doppler (SPIN-003), draw the rate', query: stereo, mode: 1, automation: {rate: {curve: false, value: 1}}, parameters: {dopl: 4, xbuf: 4}, channels: 2, check: 'draw', flag: /front\/rear state left by its level-scan pass/},
  {name: 'stereo wide centre, constant negative rate with Doppler (SPIN-002)', query: stereo, mode: 2, automation: {rate: {curve: false, value: -1.2}}, parameters: {chns: 4, dopl: 3, xbuf: 4}, channels: 4, flag: /CDP divides DOPL by it/},
  {name: 'stereo bare centre with rate curve', query: stereo, mode: 3, automation: {rate: {curve: true, points: [[0, .5], [2, 1]]}}, parameters: {chns: 5, cntr: 2}, channels: 5},
  {name: 'stereo out-of-range centre', query: stereo, mode: 2, parameters: {chns: 4, cntr: 5}, problem: /Centre channel is not/},
  {name: 'quad wide centre, two sounds', query: quad, mode: 1, auxWav: second, automation: {rate: {curve: true, points: [[0, .5], [2, 1]]}}, parameters: {chns: 5}, channels: 5, flag: /With buffer expansion 1/},
  {name: 'quad bare centre with boost (SPIN-004)', query: quad, mode: 2, auxWav: second, parameters: {chns: 6, cntr: 3, boost: 1.5, xbuf: 2}, channels: 6, flag: /Sound 2’s inner speakers/},
  {name: 'quad requires stereo', query: quad, auxWav: {...second, file: 'mono-a.wav'}, problem: /Input sounds must be stereo/}
], async afterRender(page, s) {
  assert.equal(await page.evaluate(() => CDP.page.result.channels), s.channels, 'output channel count');
  const [frames, predicted] = await page.evaluate(() => [CDP.page.result.samples.length, Math.round(CDP.page.module('spinTurntable').model.length * CDP.page.result.rate)]);
  assert.equal(predicted, frames, 'model output length (frames) = render');
  const flags = (await page.textContent('#spinStatus')) || '';
  if (s.flag) assert.match(flags, s.flag);
  if (s.check === 'draw') {
    await page.click('#spinDraw');
    const g = await page.evaluate(() => { const c = document.getElementById('spinTable'); c.scrollIntoView({block: 'center'}); const r = c.getBoundingClientRect(); return {x: r.left, y: r.top, ...JSON.parse(c.dataset.geom)}; });
    // anticlockwise on screen (left → bottom → right → top), about 0.8 s: a negative rate
    const at = a => [g.x + g.cx - g.R * Math.cos(a), g.y + g.cy + g.R * Math.sin(a)];
    await page.mouse.move(...at(0)); await page.mouse.down();
    for (let k = 1; k <= 16; k++) { await page.mouse.move(...at(k / 16 * 1.5 * Math.PI)); await page.waitForTimeout(50); }
    await page.mouse.up();
    const pts = await page.evaluate(() => CDP.page.preset().automation.parameters.rate.points);
    assert.ok(pts.length >= 4 && pts.slice(1, 4).every(([, v]) => v < 0), 'drawn rate is negative: ' + JSON.stringify(pts.slice(0, 6)));
  }
}};
