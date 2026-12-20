// CRUMBLE+ render scenarios: the plain page's checks plus the Breaking plate view. After the render the measured output
// must agree with the plate: in every time column, the channels that sound form whole channel groups of that stage
// (as the plate draws them for the ORIENT and stage times), and the view's drags must set ORIENT and the stage durations.
const assert = require('node:assert/strict');
module.exports = {program: 'crumble', wav: 'mono-a.wav', dataPanel: true, list: [
  {name: 'eight channels, orient 3, check groups against the render', mode: 1, parameters: {stt: .2, dur1: .3, dur2: .3, orient: 3}, automation: {size: {value: .12}}, channels: 8, check: 'drag'},
  {name: 'sixteen channels, orient 11, varying segment length', mode: 2, parameters: {stt: .1, dur1: .2, dur2: .2, dur3: .2, orient: 11}, automation: {size: {curve: true, points: [[0, .1], [2, .15]]}}, channels: 16},
  {name: 'reject channel out of range', mode: 1, parameters: {orient: 9}, problem: /exceeds the output channel count/},
  {name: 'reject split durations beyond end', parameters: {dur1: 1.5, dur2: 1}, problem: /extends beyond end/}
], async afterRender(page, s) {
  assert.equal(await page.evaluate(() => CDP.page.result.channels), s.channels, 'output channel count');
  const bad = await page.evaluate(() => {
    const m = CDP.page.module('crumblePlate'), {rms, cols, T} = m.measured, b = m.bounds(), peak = Math.max(...rms.flat()), out = [];
    let checked = 0;
    for (let k = 0; k < cols; k++) {
      const t = (k + .5) / cols * T;
      if (b.some(x => Math.abs(x - t) < .03)) continue;   // a segment cut before a boundary can run past it
      const on = new Set(rms.map((r, ch) => r[k] > peak * .05 ? ch + 1 : 0).filter(Boolean)); if (!on.size) continue;
      checked++;
      for (const list of m.groups(t).list) { const n = list.filter(ch => on.has(ch)).length; if (n && n < list.length) out.push(t.toFixed(3) + ' s: ' + [...on].join(',') + ' vs group ' + list.join(',')); }
    }
    return {checked, out: out.slice(0, 5)};
  });
  assert.ok(bad.checked > 50, 'columns checked: ' + bad.checked);
  assert.deepEqual(bad.out, [], 'sounding channels form whole groups');
  if (s.check === 'drag') {
    const geom = id => page.evaluate(id => { const c = document.getElementById(id); c.scrollIntoView({block: 'center'}); const r = c.getBoundingClientRect(); return {x: r.left, y: r.top, w: r.width, h: r.height, g: JSON.parse(c.dataset.geom)}; }, id);
    const state = id => page.evaluate(id => CDP.page.preset().parameters[id], id);
    let d = await geom('crDisc');   // drag the first crack from channel 3 to channel 6: crack at (6 − 1.5) / 8 of a turn from the top
    const a = (6 - 1.5) / 8 * 2 * Math.PI - Math.PI / 2;
    await page.mouse.move(d.x + d.g.handle[0], d.y + d.g.handle[1]); await page.mouse.down();
    await page.mouse.move(d.x + d.g.cx + d.g.R * .8 * Math.cos(a), d.y + d.g.cy + d.g.R * .8 * Math.sin(a), {steps: 6}); await page.mouse.up();
    assert.equal(await state('orient'), 6, 'ORIENT after the crack drag');
    const r = await geom('crRuler'), x2 = r.g.bounds[1];   // DUR1 boundary: drag right by 10 % of the ruler
    await page.mouse.move(r.x + x2, r.y + 30); await page.mouse.down(); await page.mouse.move(r.x + x2 + (r.w - r.g.L - r.g.Rm) * .1, r.y + 30, {steps: 4}); await page.mouse.up();
    const dur1 = await state('dur1'), want = .3 + .1 * r.g.T;
    assert.ok(Math.abs(dur1 - want) < .01, 'DUR1 after the ruler drag: ' + dur1 + ' (expected ' + want.toFixed(3) + ')');
    assert.equal(await state('dur2'), .3, 'DUR2 kept');
  }
}};
