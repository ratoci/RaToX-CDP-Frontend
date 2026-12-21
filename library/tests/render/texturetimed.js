// TEXTURE TIMED render scenarios. Seeded renders: byte-identical with a direct cdp-wasm run.
const assert = require('node:assert/strict');
const N = '/notedata.txt', F = '#4\n0 1 60 0 0\n0 1 63 0 0\n0 1 67 0 0\n0 1 70 0 0\n';
const R = '#4\n0 1 60 0 0\n0.5 1 60 0 0\n0.75 1 60 0 0\n1.5 1 60 0 0\n';
const IO = ['/in0.wav', '/in1.wav', '/out.wav', N];
module.exports = {
  program: 'texture', wavs: ['mono-a.wav', 'mono-b.wav'], dataPanel: true,
  list: [
    {name: 'mode 1: rhythm on a field, defaults', mode: 1, gestures: true,
      argv: ['timed', '1', ...IO, '10', '2', '1', '1', '64', '64', '0.2', '0.5', '48', '72', '-a1', '-p0.5', '-s1', '-r1'], tables: {[N]: '60 60\n' + R + F}},
    {name: 'mode 5: own rhythm, whole sounds', mode: 5, duration: 6, parameters: {whole: true, skip: .5},
      automation: {sndlast: {curve: false, value: 2}},
      preset: {texture: {line: [{t: 0, p: 60}, {t: .25, p: 60}, {t: .375, p: 60}]}},
      tables: {[N]: '60 60\n#3\n0 1 60 0 0\n0.25 1 60 0 0\n0.375 1 60 0 0\n'}},
    {name: 'an empty rhythm is refused', mode: 5, preset: {texture: {line: []}}, problem: /Write at least one note in the rhythm/}
  ],
  async afterRender(page, sc) {
    if (!sc.gestures) return;
    // The rhythm lane: one repeat = last onset + skiptime (TEXTURE-004); a click adds an onset, Option-click removes it.
    assert.equal(await page.evaluate(() => CDP.page.module('texture').period()), 3.5);
    await page.locator('#txroll').scrollIntoViewIfNeeded();
    const b = await page.locator('#txroll').boundingBox();
    const tx = t => page.evaluate(t => { const r = document.getElementById('txroll'); return 8 + t / (Math.max(3.5, 2) * 1.1) * (r.clientWidth - 16); }, t);
    await page.mouse.click(b.x + await tx(1), b.y + b.height / 2 - 30);
    let txt = await page.evaluate(() => CDP.page.module('texture').text);
    assert.equal(txt.split('\n')[1], '#5', 'one onset added');
    assert.match(txt, /\n1 1 60 0 0\n/, 'the new onset at 1 s, pitch 60');
    await page.keyboard.press('Delete');
    assert.equal((await page.evaluate(() => CDP.page.module('texture').text)).split('\n')[1], '#4', 'Delete removes it');
  }
};
