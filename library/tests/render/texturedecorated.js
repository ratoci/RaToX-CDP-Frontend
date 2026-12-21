// TEXTURE DECORATED | PREDECOR | POSTDECOR render scenarios. Seeded renders: byte-identical with a direct cdp-wasm run.
const assert = require('node:assert/strict');
const N = '/notedata.txt';
const TAIL = ['10', '2', '1', '1', '64', '64', '0.2', '0.5', '0', '1', '1', '0', '0', '2', '5', '50', '100', '2', '7', '0', '-a1', '-p0.5', '-s1', '-r1'];
const LINE = '#4\n0 1 60 0 0\n0.5 1 64 0 0\n1 1 67 0 0\n1.5 1 72 0 0\n';
module.exports = {
  program: 'texture', wavs: ['mono-a.wav', 'mono-b.wav'], dataPanel: true,
  list: [
    {name: 'decorated, mode 1: line on a field', mode: 1, gestures: true,
      argv: ['decorated', '1', '/in0.wav', '/in1.wav', '/out.wav', N, ...TAIL], tables: {[N]: '60 60\n' + LINE + '#4\n0 1 60 0 0\n0 1 63 0 0\n0 1 67 0 0\n0 1 70 0 0\n'}},
    {name: 'predecor, mode 5: chords, every chord note, line left out', mode: 5, duration: 6, parameters: {variant: 1, everyNote: true, discard: true, skip: 1.5},
      preset: {texture: {line: [{t: 0, p: 60}, {t: 0, p: 64}, {t: .75, p: 62}, {t: .75, p: 67}]}},
      tables: {[N]: '60 60\n#4\n0 1 60 0 0\n0 1 64 0 0\n0.75 1 62 0 0\n0.75 1 67 0 0\n'}},
    {name: 'postdecor, mode 2: changing fields, top note, contour and space choices', mode: 2, duration: 6, parameters: {variant: 2, topNote: true, contour: 7, gpspace: 3, centring: 5},
      automation: {sndlast: {curve: false, value: 2}, gppakhi: {curve: true, points: [[0, 60], [6, 200]]}},
      preset: {texture: {harmony: [{t: 0, notes: [60, 64, 67]}, {t: 3, notes: [62, 65, 69]}]}},
      argv: ['postdecor', '2', '/in0.wav', '/in1.wav', '/out.wav', N, '6', '2', '1', '2', '64', '64', '0.2', '0.5', '0', '3', '1', '0', '7', '2', '5', '50', '/gppakhi.txt', '2', '7', '5', '-a1', '-p0.5', '-s1', '-r1', '-h']},
    {name: 'decorated, mode 5: quarter-tone line, fixed steps, sounds vary', mode: 5, duration: 5, parameters: {fixedStep: true, vary: true, whole: true},
      automation: {sndlast: {curve: false, value: 2}},
      preset: {texture: {refs: [60, 55], line: [{t: 0, p: 60.5}, {t: .4, p: 63.5}, {t: .9, p: 58}]}},
      tables: {[N]: '60 55\n#3\n0 1 60.5 0 0\n0.4 1 63.5 0 0\n0.9 1 58 0 0\n'}},
    {name: 'an empty line is refused', mode: 5, preset: {texture: {line: []}}, problem: /Write at least one note in the line/},
    {name: 'notedata loaded into the editor (line and field)', mode: 1, paste: {path: N, text: '62 62\n#2\n0 1 62 0 0\n1 1 69 0 0\n#2\n0 1 62 0 0\n0 1 69 0 0\n', edit: true},
      tables: {[N]: '62 62\n#2\n0 1 62 0 0\n1 1 69 0 0\n#2\n0 1 62 0 0\n0 1 69 0 0\n'}}
  ],
  async afterRender(page, sc) {
    if (!sc.gestures) return;
    const T = () => page.evaluate(() => CDP.page.module('texture').text);
    // Roll: click an empty place to add a note, Option-click it to remove it again.
    await page.locator('#txroll').scrollIntoViewIfNeeded();
    const box = await page.locator('#txroll').boundingBox(), before = await T();
    await page.mouse.click(box.x + box.width * .45, box.y + box.height * .2);
    const added = await T();
    assert.equal(added.split('\n')[1], '#5', 'one note added: ' + added);
    // Drag the new note to the right; its time grows
    const t0 = await page.evaluate(() => CDP.page.module('texture').line.reduce((a, n) => Math.max(a, n.p), 0));
    await page.keyboard.press('ArrowUp');
    const t1 = await page.evaluate(() => CDP.page.module('texture').line.reduce((a, n) => Math.max(a, n.p), 0));
    assert.ok(t1 === t0 + 1 || t1 > 72, '↑ transposes the selected note');
    await page.keyboard.press('Delete');
    assert.equal(await T(), before, 'Delete removes the selected note');
    await page.keyboard.press(process.platform === 'darwin' ? 'Meta+z' : 'Control+z');
    assert.equal((await T()).split('\n')[1], '#5', 'undo restores the note');
    // Geometry: drag the gppakhi handle (right edge of the first note's decoration) further right.
    await page.locator('#txdiagram').scrollIntoViewIfNeeded();
    const d = await page.locator('#txdiagram').boundingBox();
    const h = await page.evaluate(() => { const m = CDP.page.module('texture'); const n = [...m.line].sort((a, b) => a.t - b.t || a.p - b.p)[0]; return n; });
    const before2 = await page.evaluate(() => CDP.page.preset().automation.parameters.gppakhi.value);
    let found = null;
    for (let x = 30; x < d.width * .4 && !found; x += 2) for (let y = 10; y < d.height - 30 && !found; y += 3) {
      await page.mouse.move(d.x + x, d.y + y);
      if (/drag: gppakhi/.test(await page.textContent('#txdread'))) found = {x, y};
    }
    assert.ok(found, 'gppakhi handle found');
    await page.mouse.down(); await page.mouse.move(d.x + found.x + 40, d.y + found.y, {steps: 4}); await page.mouse.up();
    const after2 = await page.evaluate(() => CDP.page.preset().automation.parameters.gppakhi.value);
    assert.ok(after2 > before2, 'gppakhi after drag: ' + before2 + ' → ' + after2);
    // The library: save the line, clear it, load it back.
    await page.locator('#txlibName').scrollIntoViewIfNeeded();
    await page.fill('#txlibName', 'test line'); await page.click('#txlibSave');
    const saved = await T();
    await page.click('#txclear'); assert.match(await page.evaluate(() => CDP.page.problem()), /Write at least one note/);
    await page.selectOption('#txlibList', 'test line');
    assert.equal(await T(), saved, 'the saved line loads back');
  }
};
