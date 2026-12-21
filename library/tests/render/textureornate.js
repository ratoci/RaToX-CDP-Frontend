// TEXTURE ORNATE | PREORNATE | POSTORNATE render scenarios. Seeded renders: byte-identical with a direct cdp-wasm run.
const assert = require('node:assert/strict');
const N = '/notedata.txt', F = '#4\n0 1 60 0 0\n0 1 63 0 0\n0 1 67 0 0\n0 1 70 0 0\n';
const L = '#4\n0 1 60 0 0\n0.5 1 64 0 0\n1 1 67 0 0\n1.5 1 72 0 0\n';
const M = '#5\n0 1 60 70 0.3\n0.1 1 61 50 0.3\n0.2 1 66 50 0.3\n0.3 1 67 60 0.3\n0.4 1 72 80 0.3\n';
const IO = ['/in0.wav', '/in1.wav', '/out.wav', N];
module.exports = {
  program: 'texture', wavs: ['mono-a.wav', 'mono-b.wav'], dataPanel: true,
  list: [
    {name: 'postornate, mode 1: line, field, ornament, defaults', mode: 1, gestures: true,
      argv: ['postornate', '1', ...IO, '10', '2', '1', '1', '64', '64', '0.2', '0.5', '0', '1', '1', '0', '0', '1', '1', '-a1', '-p0.5', '-s1', '-r1'], tables: {[N]: '60 60\n' + L + F + M}},
    {name: 'preornate, mode 5: chords, every note, top note, contour 8', mode: 5, duration: 6, parameters: {variant: 1, everyNote: true, contour: 8, skip: 1},
      preset: {texture: {line: [{t: .5, p: 60}, {t: .5, p: 67}, {t: 1.2, p: 64}]}},
      tables: {[N]: '60 60\n#3\n0.5 1 60 0 0\n0.5 1 67 0 0\n1.2 1 64 0 0\n' + M}},
    {name: 'ornate, mode 3: set, -d, -i, -h, stretch', mode: 3, duration: 6, parameters: {variant: 0, fixedStep: true, vary: true, topNote: true},
      automation: {multhi: {curve: false, value: 2}},
      argv: ['ornate', '3', ...IO, '6', '2', '1', '1', '64', '64', '0.2', '0.5', '0', '1', '1', '0', '0', '1', '2', '-a1', '-p0.5', '-s1', '-r1', '-d', '-i', '-h']},
    {name: 'an empty ornament is refused', mode: 5, preset: {texture: {motifs: [[]]}}, problem: /Every ornament needs at least one note/}
  ],
  async afterRender(page, sc) {
    if (!sc.gestures) return;
    // Ornament tab: a new ornament, then delete it again.
    await page.click('#txbtnmotifs');
    await page.click('#txmotifAdd');
    const t = await page.evaluate(() => CDP.page.module('texture').text);
    assert.match(t, /\n#1\n0 1 60 64 0\.25\n$/, 'a new ornament of one note is written last');
    await page.click('#txmotifDel');
    assert.equal((await page.evaluate(() => CDP.page.module('texture').text)).split('\n').filter(l => l.startsWith('#')).length, 3);
  }
};
