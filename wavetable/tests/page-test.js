// Browser test of library/RTXCycles.html (automatic) and library/RTXCyclesPlus.html: load test sounds, track pitch, add cycles, export, play.
// Run from the repository root: node wavetable/tests/page-test.js   (starts its own server on port 8765)
'use strict';
const {spawn} = require('child_process'), path = require('path'), fs = require('fs');
const {launch} = require('../../library/tests/browser.js');
const ROOT = path.join(__dirname, '..', '..'), OUT = path.join(__dirname, 'out');
const assert = (ok, msg) => { if (!ok) { console.error('FAIL ' + msg); process.exitCode = 1; } else console.log('ok   ' + msg); };

(async () => {
  fs.mkdirSync(OUT, {recursive: true});
  const srv = spawn('python3', ['library/tools/serve.py', '8765'], {cwd: ROOT, stdio: 'ignore'});
  await new Promise(r => setTimeout(r, 800));
  const browser = await launch();
  try {
    const page = await browser.newPage({viewport: {width: 1200, height: 1700}});
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto('http://localhost:8765/library/RTXCycles.html');
    await page.selectOption('#test', 'vox01.wav');
    await page.waitForFunction(() => /pitched/.test(document.getElementById('tstatus').textContent), null, {timeout: 60000});
    const st = await page.textContent('#tstatus'); console.log('     ' + st);
    const pct = +st.match(/(\d+) % pitched/)[1];
    assert(pct > 20, 'vox01 has pitched frames (' + pct + ' %)');
    // click in the middle of the detail view, then add evenly spaced cycles over the whole file
    const box = await page.locator('#det').boundingBox();
    await page.mouse.click(box.x + box.width * 0.4, box.y + box.height / 2);
    await page.click('#add');
    await page.fill('#nspread', '6'); await page.click('#spread');
    const n = await page.evaluate(() => window.WTApp.bag.length);
    assert(n >= 4, n + ' cycles in the bag');
    await page.click('#zcyc');
    await page.screenshot({path: path.join(OUT, 'page.png'), fullPage: true});
    const [d1] = await Promise.all([page.waitForEvent('download'), page.click('#xtable')]);
    const f1 = path.join(OUT, await d1.suggestedFilename()); await d1.saveAs(f1);
    const wav = fs.readFileSync(f1), dataAt = wav.indexOf('data'), len = wav.readUInt32LE(dataAt + 4);
    assert(len === n * 2048 * 3, 'wavetable ' + path.basename(f1) + ' has ' + n + ' × 2048 24-bit frames');
    const [d2] = await Promise.all([page.waitForEvent('download'), page.click('#xsingle')]);
    const f2 = path.join(OUT, await d2.suggestedFilename()); await d2.saveAs(f2);
    assert(fs.readFileSync(f2).readUInt32LE(0) === 0x04034b50, 'single-cycle ZIP ' + path.basename(f2));
    await page.click('#playall'); await page.click('#stop');
    assert(await page.locator('#det-kind').count() === 0, 'RTXCycles.html has no detector choice (automatic page)');
    // CyclesPlus.html with inharmonic material: spectral detector, zero-crossing edges, spectral snapshot, playback buttons.
    await page.goto('http://localhost:8765/library/RTXCyclesPlus.html');
    await page.selectOption('#test', 'bellae48.wav');
    await page.waitForFunction(() => /pitched/.test(document.getElementById('tstatus').textContent), null, {timeout: 60000});
    const info = await page.textContent('#info');
    assert(/48000 Hz/.test(info), 'decoded at the file\'s own rate: ' + info);
    await page.selectOption('#det-kind', 'partial');
    await page.waitForFunction(() => /pitched/.test(document.getElementById('tstatus').textContent) && window.WTApp.track.kind === 'partial', null, {timeout: 60000});
    const box2 = await page.locator('#det').boundingBox();
    await page.mouse.click(box2.x + box2.width * 0.3, box2.y + box2.height / 2);
    const f = await page.evaluate(() => WT.f0At(window.WTApp.track, window.WTApp.cursor));
    assert(Math.abs(f - 375) < 4, 'spectral detector on the bell: ' + f.toFixed(1) + ' Hz');
    await page.click('#s-next'); await page.click('#e-prev'); await page.click('#r-snap');
    const r = await page.evaluate(() => window.WTApp.region);
    assert(r && r.end > r.start, 'manual start/end set: ' + (r.end - r.start).toFixed(1) + ' samples');
    await page.click('#add');
    await page.selectOption('#xmode', 'snap');
    await page.click('#add');
    const items = await page.evaluate(() => window.WTApp.bag.slice(-2).map(it => !!it.region));
    assert(items[0] && !items[1], 'bag keeps the manual cut of the first item');
    await page.keyboard.down('Shift');
    await page.mouse.move(box2.x + box2.width * 0.2, box2.y + 40); await page.mouse.down(); await page.mouse.move(box2.x + box2.width * 0.6, box2.y + 40, {steps: 5}); await page.mouse.up();
    await page.keyboard.up('Shift');
    const sel = await page.evaluate(() => window.WTApp.sel);
    assert(sel && sel[1] > sel[0], 'shift-drag selects ' + (sel ? (sel[1] - sel[0]).toFixed(3) : '?') + ' s');
    await page.click('#playsel'); await page.click('#playall'); await page.click('#stop');
    await page.screenshot({path: path.join(OUT, 'page-bell.png'), fullPage: true});

    assert(!errors.length, 'no page errors' + (errors.length ? ': ' + errors.join('; ') : ''));
  } finally { await browser.close(); srv.kill(); }
})();
