// TEXTURE SIMPLE render scenarios. Every render is seeded (-r), so the page output must be byte-identical with a direct
// cdp-wasm run of the same command and notedata file. afterRender checks the Texture editor's gestures.
const assert = require('node:assert/strict');
const N = '/notedata.txt';
const ARGS = ['/notedata.txt', '10', '0.15', '0.5', '0', '1', '1', '64', '64', '0.2', '0.5', '48', '72', '0', '-a1', '-p0.5', '-s1', '-r1'];
module.exports = {
  program: 'texture', wavs: ['mono-a.wav', 'mono-b.wav'], dataPanel: true,
  list: [
    {name: 'mode 1: field (C minor 7th), defaults', mode: 1, gestures: true,
      argv: ['simple', '1', '/in0.wav', '/in1.wav', '/out.wav', ...ARGS], tables: {[N]: '60 60\n#4\n0 1 60 0 0\n0 1 63 0 0\n0 1 67 0 0\n0 1 70 0 0\n'}},
    {name: 'mode 5: no harmony, two sounds cyclic and permuted, packing curve, omit', mode: 5, duration: 6,
      parameters: {cyclic: true, permute: true, seed: 7},
      automation: {packing: {curve: true, points: [[0, .4], [6, .05]]}, sndlast: {curve: false, value: 2}, omit: {curve: false, value: 3}},
      preset: {texture: {refs: [60, 67], harmony: [{t: 0, notes: [60]}]}},
      tables: {[N]: '60 67\n'}},
    {name: 'mode 4: changing sets with quarter tones', mode: 4, duration: 6,
      preset: {texture: {refs: [60, 60], harmony: [{t: 0, notes: [60, 64.5, 67]}, {t: 3, notes: [62, 65, 69.5]}]}},
      tables: {[N]: '60 60\n#6\n0 1 60 0 0\n0 1 64.5 0 0\n0 1 67 0 0\n3 1 62 0 0\n3 1 65 0 0\n3 1 69.5 0 0\n'}},
    {name: 'mode 2: changing fields, assumed pitches per sound, whole sounds', mode: 2, duration: 5, parameters: {whole: true}, chordGestures: true,
      automation: {sndlast: {curve: false, value: 2}, minpich: {curve: true, points: [[0, 40], [5, 70]]}},
      preset: {texture: {refs: [57, 64], harmony: [{t: 0, notes: [60, 64, 67]}, {t: 2.5, notes: [62, 65, 69]}]}},
      tables: {[N]: '57 64\n#6\n0 1 60 0 0\n0 1 64 0 0\n0 1 67 0 0\n2.5 1 62 0 0\n2.5 1 65 0 0\n2.5 1 69 0 0\n'}},
    {name: 'mode 3: a set outside the pitch range is refused', mode: 3, preset: {texture: {harmony: [{t: 0, notes: [90, 94]}]}},
      problem: /does not tally with the range/},
    {name: 'sndlast above the number of sounds', mode: 5, automation: {sndlast: {curve: false, value: 3}}, problem: /sndlast goes above the number of sounds in the bank \(2\)/},
    {name: 'an empty harmony in mode 1', mode: 1, preset: {texture: {harmony: [{t: 0, notes: []}]}}, problem: /Choose the pitches of the harmonic field/},
    {name: 'notedata pasted for the render', mode: 1, paste: {path: N, text: '62 65\n#2\n0 1 61 0 0\n0 1 66 0 0\n'},
      tables: {[N]: '62 65\n#2\n0 1 61 0 0\n0 1 66 0 0\n'}},
    {name: 'notedata loaded into the editor', mode: 3, paste: {path: N, text: '62 65\n#3\n0 1 55 0 0\n0 1 59 0 0\n0 1 62 0 0\n', edit: true},
      tables: {[N]: '62 65\n#3\n0 1 55 0 0\n0 1 59 0 0\n0 1 62 0 0\n'}}
  ],
  async afterRender(page, sc) {
    if (sc.chordGestures) {
      // Chord strip: drag the chord at 2.5 s to about 3.5 s, double-click at 1 s to add a chord, clear its notes.
      await page.click('#txbtnharmony');
      await page.locator('#txchords').scrollIntoViewIfNeeded();
      const b = await page.locator('#txchords').boundingBox(), X = t => b.x + 8 + t / 5 * (b.width - 16), Y = b.y + b.height / 2;
      const chords = () => page.evaluate(() => CDP.page.module('texture').harmony.map(c => c.t + ':' + c.notes.length).sort().join(' '));
      await page.mouse.move(X(2.5), Y); await page.mouse.down(); await page.mouse.move(X(3), Y, {steps: 3}); await page.mouse.move(X(3.5), Y, {steps: 3}); await page.mouse.up();
      assert.equal(await chords(), '0:3 3.5:3', 'chord dragged to 3.5 s');
      await page.mouse.dblclick(X(1), Y);
      assert.equal(await chords(), '0:3 1:3 3.5:3', 'double-click adds a copy of the chord in force at 1 s');
      await page.click('#txchordClear');
      assert.equal(await chords(), '0:3 1:0 3.5:3', 'Clear chord empties the new chord');
      assert.equal(await page.inputValue('#txchordT'), '1');
      return;
    }
    if (!sc.gestures) return;
    // Drag the top edge of the pitch band (maxpich) in the geometry diagram up by about 6 semitones.
    await page.locator('#txdiagram').scrollIntoViewIfNeeded();
    const box = await page.locator('#txdiagram').boundingBox();
    const geo = await page.evaluate(() => { const c = document.getElementById('txdiagram'); return {w: c.clientWidth, h: c.clientHeight}; });
    const before = await page.evaluate(() => CDP.page.preset().automation.parameters.maxpich.value);
    // find the y of maxpich by scanning for the hover readout
    let y0 = null;
    for (let y = 12; y < geo.h - 30; y += 2) {
      await page.mouse.move(box.x + geo.w / 2, box.y + y);
      if (/drag: maxpich/.test(await page.textContent('#txdread'))) { y0 = y; break; }
    }
    assert.ok(y0 !== null, 'maxpich edge found in the diagram');
    await page.mouse.down(); await page.mouse.move(box.x + geo.w / 2, box.y + y0 - 40, {steps: 5}); await page.mouse.up();
    const after = await page.evaluate(() => CDP.page.preset().automation.parameters.maxpich.value);
    assert.ok(after > before && Number.isInteger(after), 'maxpich after drag: ' + before + ' → ' + after);
    // Harmony keyboard: click a key to add a pitch to the field; the notedata follows.
    await page.click('#txbtnharmony');
    const k = await page.locator('#txkeys').boundingBox();
    const t0 = await page.evaluate(() => CDP.page.module('texture').text);
    await page.mouse.click(k.x + k.width * .5, k.y + k.height * .85);   // a white key near the middle
    const t1 = await page.evaluate(() => CDP.page.module('texture').text);
    assert.notEqual(t1, t0, 'keyboard click changes the field');
    assert.equal(t1.split('\n')[1], '#5', 'five pitches in the field after one click');
    // Typed pitches with a quarter tone
    await page.fill('#txchordText', 'C4 Eb4+50 G4'); await page.press('#txchordText', 'Enter');
    assert.equal(await page.evaluate(() => CDP.page.module('texture').text), '60 60\n#3\n0 1 60 0 0\n0 1 63.5 0 0\n0 1 67 0 0\n');
  }
};
