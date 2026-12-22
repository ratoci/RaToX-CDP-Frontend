// FRAME SHIFT+ render scenarios (modes 1-2). The source is a four-channel sound with noise on channel 1 only, so every
// output speaker's level comes from input channel 1. The Snake ring's computed levels (FRAME_SNAKE, a port of rotate()
// in standalone/frame.c) must match the render: per 20 ms window, the share of each speaker in the total level.
// Also: FRAME-003 (anticlockwise start one speaker back) is shown and matches the render, and drawing a route by
// clicking speakers writes the snake file and renders.
const assert = require('node:assert/strict');
const rate = 48000, chans = 4, seconds = 3;
function quadNoise() {
  const frames = rate * seconds, data = Buffer.alloc(frames * chans * 2); let seed = 1;
  for (let f = 0; f < frames; f++) { seed = (seed * 1103515245 + 12345) & 0x7fffffff; data.writeInt16LE(Math.round((seed / 0x7fffffff * 2 - 1) * 8000), f * chans * 2); }
  const h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVE', 8); h.write('fmt ', 12); h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20); h.writeUInt16LE(chans, 22); h.writeUInt32LE(rate, 24); h.writeUInt32LE(rate * chans * 2, 28); h.writeUInt16LE(chans * 2, 32); h.writeUInt16LE(16, 34);
  h.write('data', 36); h.writeUInt32LE(data.length, 40);
  return Buffer.concat([h, data]);
}
const rerender = async page => {
  await page.evaluate(() => { window.__prev = CDP.page.result; }); await page.click('#render');
  await page.waitForFunction(() => (CDP.page.result && CDP.page.result !== window.__prev) || document.getElementById('status').textContent.match(/error|CDP:/i), null, {timeout: 60000});
  assert.notEqual(await page.evaluate(() => CDP.page.result === window.__prev), true, 'render after the edit: ' + await page.textContent('#status'));
};
async function compare(page, label) {
  const worst = await page.evaluate(() => {
    const mod = CDP.page.module('frameSnake'), res = CDP.page.result, win = Math.round(.02 * res.rate), n = res.channels; let worst = {d: 0};
    for (let s = 0; s + win <= res.pcm[0].length; s += win * 5) {
      const meas = res.pcm.map(ch => { let a = 0; for (let i = s; i < s + win; i++) a += ch[i] * ch[i]; return a; });
      const pred = new Array(n).fill(0);
      for (let i = s; i < s + win; i += 16) mod.gainsAt(i / res.rate, 0).forEach((g, o) => { pred[o] += g * g; });
      const mt = meas.reduce((a, b) => a + b, 0), pt = pred.reduce((a, b) => a + b, 0);
      if (mt < 1e-9) continue;
      for (let o = 0; o < n; o++) { const d = Math.abs(meas[o] / mt - pred[o] / pt); if (d > worst.d) worst = {d, t: s / res.rate, o: o + 1, meas: meas.map(v => (v / mt).toFixed(3)), pred: pred.map(v => (v / pt).toFixed(3))}; }
    }
    return worst;
  });
  assert.ok(worst.d < .03, label + ': computed and rendered speaker shares differ by ' + worst.d.toFixed(3) + ' at ' + worst.t + ' s, speaker ' + worst.o + ' (render ' + worst.meas + ', computed ' + worst.pred + ')');
}
module.exports = {program: 'frame', wav: 'stereo.wav', dataPanel: true, makeSource: () => quadNoise(), list: [
  {name: 'mode 1 clockwise with a breakpoint rotation: computed levels match the render', mode: 1, automation: {rotation: {curve: true, points: [[0, .2], [3, 1.5]]}}, check: 'compare'},
  {name: 'mode 1 anticlockwise with a snake and smear: FRAME-003 shown, levels match', mode: 1, parameters: {smear: .1}, automation: {rotation: {curve: false, value: -.7}}, frame003: true,
    preset: {snake: '0 2 4 1 3\n1.3 4 3 2 1\n'}, check: 'anti'},
  {name: 'mode 2 two rates: levels match', mode: 2, automation: {rotation: {curve: false, value: .6}, rotation2: {curve: false, value: -1.1}}, frame003: true, check: 'compare'},
  {name: 'mode 1: draw a route by clicking speakers, then render', mode: 1, automation: {rotation: {curve: false, value: .5}}, check: 'draw'}
], async afterRender(page, s) {
  assert.equal(await page.evaluate(() => CDP.page.result.channels), chans, 'output channels');
  const flags = await page.textContent('#fsStatus');
  if (s.check === 'compare' || s.check === 'anti') await compare(page, s.name);
  if (s.frame003) assert.match(flags, /Anticlockwise, CDP start/); else assert.doesNotMatch(flags, /Anticlockwise, CDP start/);
  if (s.check === 'anti') {
    const g = await page.evaluate(() => CDP.page.module('frameSnake').gainsAt(0, 0).map(v => +v.toFixed(2)));
    assert.ok(g[2] > .5 && g[0] < .1, 'FRAME-003: channel 1 starts one route step back, on speaker 3 (route 2 4 1 3): ' + g);
  }
  if (s.check === 'draw') {
    await page.click('#fsDraw');
    const geom = await page.evaluate(() => { const c = document.getElementById('fsRing'); c.scrollIntoView({block: 'center'}); const r = c.getBoundingClientRect(); return {x: r.left, y: r.top, spk: JSON.parse(c.dataset.geom).spk}; });
    for (const k of [3, 1, 4, 2]) { const [x, y] = geom.spk[k - 1]; await page.mouse.click(geom.x + x, geom.y + y); }
    const text = (await page.evaluate(() => CDP.page.module('snake').text())).trim();
    assert.equal(text, '0 3 1 4 2', 'snake file from the clicked route');
    await rerender(page); await compare(page, 'drawn route');
  }
}};
