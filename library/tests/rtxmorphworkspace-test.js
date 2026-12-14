// Browser test of library/RTXMorphWorkspace.html (tool page, not in run.js: it has no scenario file).
// Run from the repository root: node library/tests/rtxmorphworkspace-test.js   (starts its own server on port 8767)
// Loads two test sounds, measures them, runs every CDP step once, checks lengths and the matched pitch, Undo,
// the script, and the morph render (pvoc anal, morph morph, pvoc synth) with playback.
'use strict';
const {spawn} = require('child_process'), path = require('path'), fs = require('fs');
const {launch} = require('./browser.js');
const ROOT = path.join(__dirname, '..', '..'), OUT = path.join(__dirname, 'out');
const assert = (ok, msg) => { if (!ok) { console.error('FAIL ' + msg); process.exitCode = 1; } else console.log('ok   ' + msg); };

(async () => {
  fs.mkdirSync(OUT, {recursive: true});
  const srv = spawn('python3', ['library/tools/serve.py', '8767'], {cwd: ROOT, stdio: 'ignore'});
  await new Promise(r => setTimeout(r, 800));
  const browser = await launch();
  try {
    const ctx = await browser.newContext({viewport: {width: 1200, height: 1800}});
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto('http://localhost:8767/library/RTXMorphWorkspace.html');
    const S = (i, k) => page.evaluate(([i, k]) => { const s = MorphWorkspace.S[i]; return k === 'd' ? s.w.d : k === 'steps' ? s.steps.length : s[k]; }, [i, k]);
    const idle = i => page.waitForFunction(i => { const s = MorphWorkspace.S[i]; return s.w && !s.busy && s.track; }, i, {timeout: 120000});
    const stepDone = (i, n) => page.waitForFunction(([i, n]) => { const s = MorphWorkspace.S[i]; return !s.busy && s.steps.length === n && s.track; }, [i, n], {timeout: 120000});
    await page.selectOption('#testA', 'vox01.wav'); await idle(0);
    await page.selectOption('#testB', 'vox01-low.wav'); await idle(1);
    const fa = await S(0, 'f'), fb = await S(1, 'f');
    assert(fa > 50 && fb > 50, 'both measured with YIN: A ' + fa.toFixed(2) + ' Hz, B ' + fb.toFixed(2) + ' Hz');
    // Tape transposition B to A: the measured pitch of B then lies within 0.3 semitones of A.
    const dB = await S(1, 'd');
    await page.click('#bToA'); await stepDone(1, 1);
    const fb2 = await S(1, 'f'), diff = Math.abs(12 * Math.log2(fb2 / fa));
    assert(diff < 0.3, 'tape (modify speed 2): B now ' + fb2.toFixed(2) + ' Hz, ' + diff.toFixed(3) + ' st from A');
    assert(Math.abs(await S(1, 'd') - dB) > 0.01, 'tape transposition changes the length');
    // Spectral transposition A to B: length kept within PVOC padding.
    await page.selectOption('#method', 'spectral');
    const dA = await S(0, 'd');
    await page.click('#aToB'); await stepDone(0, 1);
    const fa2 = await S(0, 'f'), fbNow = await S(1, 'f');
    assert(Math.abs(12 * Math.log2(fa2 / fbNow)) < 0.4, 'spectral (pvoc anal, repitch transpose 3, pvoc synth): A now ' + fa2.toFixed(2) + ' Hz');
    assert(Math.abs(await S(0, 'd') - dA) < 0.05, 'spectral transposition keeps the length (' + dA.toFixed(3) + ' → ' + (await S(0, 'd')).toFixed(3) + ' s)');
    // Selection by drag, then cut.
    await page.locator('#sonoA').scrollIntoViewIfNeeded(); const box = await page.locator('#sonoA').boundingBox();
    await page.mouse.move(box.x + box.width * .2, box.y + 50); await page.mouse.down();
    await page.mouse.move(box.x + box.width * .6, box.y + 60, {steps: 5}); await page.mouse.up();
    const sel = await S(0, 'sel');
    assert(sel && sel[1] > sel[0], 'drag selects ' + sel.map(x => x.toFixed(3)).join('–') + ' s');
    await page.click('#cutA'); await stepDone(0, 2);
    assert(Math.abs(await S(0, 'd') - (sel[1] - sel[0])) < 0.01, 'sfedit cut keeps the selection: ' + (await S(0, 'd')).toFixed(3) + ' s');
    // Silence at start and end, reverb.
    let d = await S(0, 'd');
    await page.fill('#silA', '0.25'); await page.click('#silSA'); await stepDone(0, 3);
    assert(Math.abs(await S(0, 'd') - d - .25) < 0.005, 'sfedit insil at 0 adds 0.25 s');
    d = await S(0, 'd');
    await page.click('#silEA'); await stepDone(0, 4);
    assert(Math.abs(await S(0, 'd') - d - .25) < 0.005, 'silend silend 1 adds 0.25 s at the end');
    d = await S(0, 'd');
    await page.fill('#rvbTailA', '0.5'); await page.click('#rvbA'); await stepDone(0, 5);
    assert(Math.abs(await S(0, 'd') - d - .5) < 0.01, 'reverb adds the 0.5 s tail, mono output');
    // Undo.
    await page.click('#undoA'); await stepDone(0, 4);
    assert(Math.abs(await S(0, 'd') - d) < 1e-6, 'Undo returns to the sound before the reverb');
    const script = await page.evaluate(() => MorphWorkspace.script());
    for (const k of ['modify speed 2', 'pvoc anal 1', 'repitch transpose 3', 'pvoc synth', 'sfedit cut 1', 'sfedit insil 1', 'silend silend 1'])
      assert(script.includes(k), 'script has ' + k);
    assert(!(await page.textContent('#status')).includes('failed'), 'no failed step: ' + await page.textContent('#status'));
    // Morph on the page: default map (whole overlap), render, play twice, script.
    await page.waitForFunction(() => !document.getElementById('render').disabled);
    await page.click('#render');
    await page.waitForFunction(() => MorphWorkspace.R.bytes || /failed/.test(document.getElementById('status').textContent), null, {timeout: 180000});
    const st2 = await page.textContent('#status');
    assert(/Morph rendered/.test(st2), 'morph rendered: ' + st2);
    await page.click('#playR'); await page.waitForTimeout(300); await page.click('#stopR'); await page.click('#playR'); await page.click('#stopR');
    const full = await page.evaluate(() => MorphWorkspace.script());
    for (const k of ['cp ', 'pvoc anal 1 ', 'morph morph 1 A.ana B.ana morph.ana', 'pvoc synth morph.ana', 'modify loudness 1'])
      assert(full.includes(k), 'script has ' + k.trim());
    fs.writeFileSync(path.join(OUT, 'rtxmorphworkspace.sh'), full);
    await page.screenshot({path: path.join(OUT, 'rtxmorphworkspace.png'), fullPage: true});
    // Two analysis files loaded directly: resynthesised for display, morphed as they are.
    const anas = await page.evaluate(async () => {
      const out = [];
      for (const n of ['vox01.wav', 'vox01-low.wav']) {
        let b = new Uint8Array(await (await fetch('test-sounds/' + n)).arrayBuffer());
        b = (await CDP.batch(['modify'], [['loudness', '1', '/in.wav', '-f/out.wav', '1']], {'/in.wav': b}).done)[0].bytes;   // same sample type
        out.push(Array.from((await CDP.batch(['pvoc'], [['anal', '1', '/in.wav', '/out.wav', '-c1024', '-o3']], {'/in.wav': b}).done)[0].bytes));
      }
      return out;
    });
    await page.setInputFiles('#fileA', {name: 'one.ana', mimeType: 'application/octet-stream', buffer: Buffer.from(anas[0])});
    await page.waitForFunction(() => MorphWorkspace.S[0].ana && MorphWorkspace.S[0].track && !MorphWorkspace.S[0].busy, null, {timeout: 120000});
    await page.setInputFiles('#fileB', {name: 'two.ana', mimeType: 'application/octet-stream', buffer: Buffer.from(anas[1])});
    await page.waitForFunction(() => MorphWorkspace.S[1].ana && MorphWorkspace.S[1].track && !document.getElementById('render').disabled, null, {timeout: 120000});
    await page.evaluate(() => { MorphWorkspace.R.bytes = null; });
    await page.click('#render');
    await page.waitForFunction(() => /rendered|failed/.test(document.getElementById('status').textContent) && MorphWorkspace.R.bytes || /failed/.test(document.getElementById('status').textContent), null, {timeout: 180000});
    const st3 = await page.textContent('#status');
    assert(/from the two analysis files/.test(st3), 'morph of two .ana files: ' + st3);
    const sc = await page.evaluate(() => MorphWorkspace.script());
    assert(sc.includes("pvoc synth 'one.ana' A-one.wav") && sc.includes('morph morph 1 one.ana two.ana morph.ana'), 'script uses the analysis files');
    assert(!errors.length, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  } finally { await browser.close(); srv.kill(); }
})();
