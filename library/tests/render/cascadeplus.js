// CASCADE+ render scenarios: the plain page's checks plus the Echo staircase. The page's plan must give the output channel
// count CDP writes, and in the 8-channel modes (no RAND, CLIPMAX, ECHOSMAX) the channels that sound in the render at the
// middle of each echo slot must be exactly the ones the staircase puts there. Cut-time mode: clicking the waveform adds a cut.
const assert = require('node:assert/strict');
const base = {parameters: {seed: 17}, automation: {echos: {value: 3}, clipsize: {value: .5}}};
module.exports = {program: 'cascade', wav: 'mono-a.wav', dataPanel: true, list: [
  {name: 'mode 1, keep source channels', mode: 1, ...base, channels: 1},
  {name: 'mode 2, pan right (stereo)', mode: 2, ...base, channels: 2},
  {name: 'mode 3, alternate left and right (stereo)', mode: 3, ...base, channels: 2},
  {name: 'mode 4, clockwise over 8 channels: lanes match the render', mode: 4, ...base, channels: 8, check: 'lanes'},
  {name: 'mode 5, alternate direction over 8 channels: lanes match the render', mode: 5, ...base, channels: 8, check: 'lanes'},
  {name: 'mode 9, cut times, add a cut by clicking the waveform', mode: 9, ...base, preset: {cuts: '.4 .9 1.5\n'}, channels: 8, check: 'cuts'},
  {name: 'mode 4 with RAND (approximate plan)', mode: 4, parameters: {seed: 17}, automation: {echos: {value: 3}, clipsize: {value: .5}, rand: {value: .3}}, channels: 8, check: 'random'}
], async afterRender(page, s) {
  assert.equal(await page.evaluate(() => CDP.page.result.channels), s.channels, 'output channel count');
  assert.equal(await page.evaluate(() => CDP.page.module('cascadeStairs').plan.nOut), s.channels, 'plan channel count');
  if (s.check === 'random') assert.match(await page.textContent('#casInfo'), /randomises/);
  if (s.check === 'lanes') {
    const bad = await page.evaluate(() => {
      const m = CDP.page.module('cascadeStairs'), {plan, measured} = m, out = [], len = plan.sets[0].echoes[0].len;
      for (let slot = 0; slot < 6; slot++) {
        const t = slot * len + len / 2, want = new Set();
        plan.sets.forEach(set => set.echoes.forEach(e => { if (t > e.t + .02 && t < e.t + e.len - .02) want.add(e.ch + 1); }));
        const col = Math.floor(t / measured.T * measured.rms[0].length), got = new Set(measured.rms.map((r, ch) => r[col] > 1e-5 ? ch + 1 : 0).filter(Boolean));
        const a = [...want].sort().join(','), b = [...got].sort().join(',');
        if (a !== b) out.push(t.toFixed(2) + ' s: plan ' + a + ' · render ' + b);
      }
      return out;
    });
    assert.deepEqual(bad, [], 'sounding channels per echo slot');
  }
  if (s.check === 'cuts') {
    const g = await page.evaluate(() => { const c = document.getElementById('casSource'); c.scrollIntoView({block: 'center'}); const r = c.getBoundingClientRect(); return {x: r.left, y: r.top, w: r.width, h: r.height}; });
    const d = await page.evaluate(() => CDP.page.module('cascadeStairs').plan && document.getElementById('casSource') && JSON.parse(document.getElementById('casSource').dataset.geom).d);
    await page.mouse.click(g.x + g.w * 1.2 / d, g.y + g.h / 2);
    const text = await page.evaluate(() => CDP.page.module('cuts').text().trim());
    assert.match(text, /^0?\.4 0?\.9 1\.2\d* 1\.5$/, 'cut added at 1.2 s: ' + text);
  }
}};
