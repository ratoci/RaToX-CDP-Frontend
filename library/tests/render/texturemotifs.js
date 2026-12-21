// TEXTURE MOTIFS | MOTIFSIN render scenarios. Seeded renders: byte-identical with a direct cdp-wasm run.
const assert = require('node:assert/strict');
const N = '/notedata.txt', F = '#4\n0 1 60 0 0\n0 1 63 0 0\n0 1 67 0 0\n0 1 70 0 0\n';
const M = '#5\n0 1 60 70 0.3\n0.1 1 61 50 0.3\n0.2 1 66 50 0.3\n0.3 1 67 60 0.3\n0.4 1 72 80 0.3\n';
const IO = ['/in0.wav', '/in1.wav', '/out.wav', N];
module.exports = {
  program: 'texture', wavs: ['mono-a.wav', 'mono-b.wav'], dataPanel: true,
  list: [
    {name: 'motifs, mode 1: a motif on a field, defaults', mode: 1, gestures: true,
      argv: ['motifs', '1', ...IO, '10', '1', '0.5', '0', '1', '1', '64', '64', '48', '72', '0', '1', '1', '0', '0', '1', '1', '-a1', '-p0.5', '-s1', '-r1'], tables: {[N]: '60 60\n' + F + M}},
    {name: 'motifs, mode 5: two motifs, time stretch, same lengths', mode: 5, duration: 6, parameters: {fixedStep: true, vary: true, contour: 3},
      automation: {sndlast: {curve: false, value: 2}, multlo: {curve: false, value: .5}, multhi: {curve: false, value: 2}},
      preset: {texture: {motifs: [[{t: 0, p: 60, amp: 90, dur: .2}, {t: .15, p: 64.5, amp: 60, dur: .4}], [{t: 0, p: 55, amp: 70, dur: .3}, {t: 0, p: 62, amp: 70, dur: .3}]]}},
      tables: {[N]: '60 60\n#2\n0 1 60 90 0.2\n0.15 1 64.5 60 0.4\n#2\n0 1 55 70 0.3\n0 1 62 70 0.3\n'}},
    {name: 'motifsin, mode 3: every note on a set', mode: 3, duration: 6, parameters: {variant: 1},
      argv: ['motifsin', '3', ...IO, '6', '1', '0.5', '0', '1', '1', '64', '64', '48', '72', '0', '1', '1', '0', '0', '1', '1', '-a1', '-p0.5', '-s1', '-r1']},
    {name: 'motifsin has no mode 5', mode: 5, parameters: {variant: 1}, problem: /MOTIFSIN has no mode 5/},
    {name: 'a motif note of length 0 is refused', mode: 5, preset: {texture: {motifs: [[{t: 0, p: 60, amp: 64, dur: 0}]]}}, problem: /length above 0/},
    {name: 'notedata loaded into the editor (field and two motifs)', mode: 1, paste: {path: N, text: '62 62\n#1\n0 1 62 0 0\n#2\n0 1 60 64 0.2\n0.2 1 67 80 0.4\n#1\n0 1 72 50 1\n', edit: true},
      tables: {[N]: '62 62\n#1\n0 1 62 0 0\n#2\n0 1 60 64 0.2\n0.2 1 67 80 0.4\n#1\n0 1 72 50 1\n'}}
  ],
  async afterRender(page, sc) {
    if (!sc.gestures) return;
    const T = () => page.evaluate(() => CDP.page.module('texture').text);
    await page.click('#txbtnmotifs');
    await page.locator('#txroll').scrollIntoViewIfNeeded();
    // Drag the right end of the first note's bar: its length changes (grid 50 ms).
    const end = await page.evaluate(() => { const m = CDP.page.module('texture'), n = m.motifs[0][0], r = m.rollXY(n.t + n.dur, n.p); return {x: r.x - 1, y: r.y + 3, px: r.px}; });
    const b = await page.locator('#txroll').boundingBox();
    await page.mouse.move(b.x + end.x, b.y + end.y); await page.mouse.down(); await page.mouse.move(b.x + end.x + end.px * 2, b.y + end.y, {steps: 4}); await page.mouse.up();
    assert.match(await T(), /\n0 1 60 70 0\.5\n/, 'length of the first motif note dragged from 0.3 to 0.5 s');
    // Level field of the selected note
    await page.fill('#txselA', '100'); await page.press('#txselA', 'Enter');
    assert.match(await T(), /\n0 1 60 100 0\.5\n/, 'level typed');
    // A second motif, then the library
    await page.click('#txmotifCopy');
    assert.equal((await T()).split('\n').filter(l => l.startsWith('#')).length, 3, 'field + two motifs');
    await page.fill('#txlibName', 'test motif'); await page.click('#txlibSave');
    await page.click('#txclear'); assert.match(await page.evaluate(() => CDP.page.problem()), /Every motif needs at least one note/);
    await page.selectOption('#txlibList', 'test motif');
    assert.equal(await page.evaluate(() => CDP.page.problem()), '');
  }
};
