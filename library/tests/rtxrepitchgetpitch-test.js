// Browser test of library/RTXRepitchGetpitch.html (RTX tool page, not in run.js: it has no scenario file).
// Run from the repository root: node library/tests/rtxrepitchgetpitch-test.js   (starts its own server on port 8768)
// Loads a test sound, checks the three traces, checks that an unedited export of the CDP trace equals the .frq that
// repitch getpitch writes (apart from the DATE property), edits the trace (octave, undo, move, draw, erase, smooth),
// and has CDP read the exported pitch file (pitchinfo info here, pitchinfo hear + pvoc synth on the page).
'use strict';
const {spawn} = require('child_process'), path = require('path'), fs = require('fs');
const {launch} = require('./browser.js');
const ROOT = path.join(__dirname, '..', '..'), OUT = path.join(__dirname, 'out');
const assert = (ok, msg) => { if (!ok) { console.error('FAIL ' + msg); process.exitCode = 1; } else console.log('ok   ' + msg); };

function chunks(b) {
  const out = {};
  for (let at = 12; at + 8 <= b.length;) { const n = b.readUInt32LE(at + 4), id = b.toString('latin1', at, at + 4); out[id] = b.subarray(at + 8, at + 8 + n); out.order = (out.order || []).concat(id); at += 8 + n + n % 2; }
  return out;
}
const noDate = list => list.toString('latin1').replace(/DATE\n[0-9A-F]{8}/i, 'DATE');

(async () => {
  fs.mkdirSync(OUT, {recursive: true});
  const {CDP} = await import(path.join(ROOT, 'node_modules', 'cdp-wasm', 'src', 'index.js'));
  const cdp = new CDP({});
  const srv = spawn('python3', ['library/tools/serve.py', '8768'], {cwd: ROOT, stdio: 'ignore'});
  await new Promise(r => setTimeout(r, 800));
  const browser = await launch();
  try {
    const page = await (await browser.newContext({viewport: {width: 1200, height: 1600}})).newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto('http://localhost:8768/library/RTXRepitchGetpitch.html');
    await page.selectOption('#test', 'vox01.wav');
    await page.waitForFunction(() => /^Analysed|failed/.test(document.getElementById('status').textContent), null, {timeout: 180000});
    assert(/^Analysed/.test(await page.textContent('#status')), 'analysis: ' + await page.textContent('#status'));
    const info = await page.evaluate(() => { const S = RTXGetpitch.S; const c = k => Array.from(S.series[k]).filter(v => v > 0).length; return {n: S.cdp.frames, cdp: c('cdp'), yin: c('yin'), partial: c('partial'), len: ['cdp', 'yin', 'partial'].map(k => S.series[k].length), offset: S.offset}; });
    assert(info.len.every(l => l === info.n), 'three traces on the CDP grid of ' + info.n + ' windows');
    assert(info.cdp > info.n * .8 && info.yin > 50 && info.partial > 50, 'pitched windows: CDP ' + info.cdp + ', YIN ' + info.yin + ', partial ' + info.partial);
    assert(Math.abs(info.offset) < .02, 'alignment offset ' + (info.offset * 1000).toFixed(1) + ' ms');

    // An unedited copy of the CDP trace, written with gaps kept, equals repitch getpitch's own .frq (DATE aside).
    const wav = fs.readFileSync(path.join(ROOT, 'library', 'test-sounds', 'vox01.wav'));
    const ana = (await cdp.run('pvoc', ['anal', '1', '/in.wav', '/in.ana', '-c1024', '-o3'], {inputs: {'/in.wav': wav}, outputs: ['/in.ana']})).outputs['/in.ana'];
    const ref = Buffer.from((await cdp.run('repitch', ['getpitch', '1', '/in.ana', '/tone.ana', '/p.frq', '-l50', '-h1200'], {inputs: {'/in.ana': ana}, outputs: ['/p.frq']})).outputs['/p.frq']);
    await page.selectOption('#from', 'cdp'); await page.click('#take'); await page.selectOption('#gaps', 'keep');
    const plain = Buffer.from(await page.evaluate(() => Array.from(RTXGetpitch.frqBytes(RTXGetpitch.exportValues()))));
    const a = chunks(plain), b = chunks(ref);
    assert(a.order.join() === b.order.join(), 'chunk layout ' + a.order.join(', ') + ' (CDP .frq: ' + b.order.join(', ') + ')');
    assert(a['fmt '].equals(b['fmt ']) && noDate(a.LIST) === noDate(b.LIST), 'fmt chunk and sfif properties equal CDP\'s');
    assert(a.data.equals(b.data), 'pitch data equal to repitch getpitch output (' + a.data.length / 4 + ' windows)');

    // Editing: select a range, octave up, undo; move the selection by dragging; draw; erase; smooth.
    const box = await page.locator('#main').boundingBox();
    const X = f => box.x + 48 + f * (box.width - 92), Ymid = box.y + 6 + (box.height - 24) / 2;   // plot area: 6 px top, 18 px bottom
    await page.mouse.move(X(.3), box.y + 40); await page.mouse.down(); await page.mouse.move(X(.45), box.y + 40, {steps: 5}); await page.mouse.up();
    const sel = await page.evaluate(() => RTXGetpitch.S.sel);
    assert(sel && sel[1] > sel[0], 'drag selects windows ' + (sel || []).join('–'));
    const before = await page.evaluate(() => Array.from(RTXGetpitch.S.edit));
    await page.click('#octUp');
    const up = await page.evaluate(() => Array.from(RTXGetpitch.S.edit));
    const k = before.findIndex((v, i) => i >= sel[0] && i <= sel[1] && v > 0);
    assert(Math.abs(up[k] / before[k] - 2) < 1e-4 && up[sel[1] + 3] === before[sel[1] + 3], 'Octave up doubles the selection only');
    await page.click('#undo');
    assert((await page.evaluate(() => Array.from(RTXGetpitch.S.edit))).every((v, i) => v === before[i]), 'Undo restores the trace');
    const yOf = await page.evaluate(i => { const S = RTXGetpitch.S, c = document.getElementById('main'), v = S.view, ph = c.clientHeight - 24; return 6 + (Math.log(v.f1) - Math.log(S.edit[i])) / (Math.log(v.f1) - Math.log(v.f0)) * ph; }, k);
    const xOf = await page.evaluate(i => { const S = RTXGetpitch.S, c = document.getElementById('main'), v = S.view; return 48 + (i / S.cdp.rate + S.offset - v.t0) / (v.t1 - v.t0) * (c.clientWidth - 92); }, k);
    await page.check('#snap');
    await page.mouse.move(box.x + xOf, box.y + yOf); await page.mouse.down(); await page.mouse.move(box.x + xOf, box.y + yOf - 40, {steps: 6}); await page.mouse.up();
    const moved = await page.evaluate(() => Array.from(RTXGetpitch.S.edit));
    const cents = 1200 * Math.log2(moved[k] / before[k]);
    assert(cents > 50 && Math.abs(cents / 100 - Math.round(cents / 100)) < 1e-3, 'dragging the line moves the selection by whole semitones: ' + cents.toFixed(1) + ' cents');
    await page.uncheck('#snap');
    await page.click('button[data-tool="draw"]');
    await page.keyboard.press('Escape');
    await page.mouse.move(X(.7), Ymid); await page.mouse.down(); await page.mouse.move(X(.75), Ymid, {steps: 5}); await page.mouse.up();
    const drawn = await page.evaluate(() => { const S = RTXGetpitch.S, i = Math.round((S.view.t0 + .725 * (S.view.t1 - S.view.t0) - S.offset) * S.cdp.rate); return S.edit[i]; });
    const mid = await page.evaluate(() => { const v = RTXGetpitch.S.view; return Math.sqrt(v.f0 * v.f1); });
    assert(Math.abs(12 * Math.log2(drawn / mid)) < .5, 'Draw writes the pitch under the pointer: ' + drawn.toFixed(1) + ' Hz (centre ' + mid.toFixed(1) + ' Hz)');
    await page.click('button[data-tool="erase"]');
    await page.mouse.move(X(.8), Ymid); await page.mouse.down(); await page.mouse.move(X(.82), Ymid, {steps: 3}); await page.mouse.up();
    const erased = await page.evaluate(() => { const S = RTXGetpitch.S, i = Math.round((S.view.t0 + .81 * (S.view.t1 - S.view.t0) - S.offset) * S.cdp.rate); return S.edit[i]; });
    assert(erased === -1, 'Erase marks windows as no pitch (−1)');
    await page.click('#smooth');
    assert((await page.evaluate(() => RTXGetpitch.S.undo.length)) >= 4, 'every edit can be undone');

    // Export with interpolation: no −1 left; CDP reads the file.
    await page.selectOption('#gaps', 'interp');
    const edited = Buffer.from(await page.evaluate(() => Array.from(RTXGetpitch.frqBytes(RTXGetpitch.exportValues()))));
    const vals = []; const d = chunks(edited).data; for (let i = 0; i < d.length; i += 4) vals.push(d.readFloatLE(i));
    assert(!vals.slice(1).includes(-1), 'interpolated export has no unpitched windows after the first');
    fs.writeFileSync(path.join(OUT, 'rtxrepitchgetpitch-edited.frq'), edited);
    const infoRun = await cdp.run('pitchinfo', ['info', '/in.frq'], {inputs: {'/in.frq': edited}, outputs: []});
    assert(/MAX PITCH/.test(infoRun.stdout), 'pitchinfo info reads the exported file: ' + (infoRun.stdout.match(/MEAN PITCH[^\n]*/) || [''])[0]);
    const smooth = await cdp.run('repitch', ['smooth', '1', '/in.frq', '/out.frq', '100'], {inputs: {'/in.frq': edited}, outputs: ['/out.frq']});
    assert(smooth.outputs['/out.frq']?.length > 100, 'repitch smooth accepts the exported file');

    // Listening layer through CDP: pitchinfo hear + pvoc synth on the exported file.
    await page.selectOption('#pitchSrc', 'frq');
    await page.click('#play');
    await page.waitForFunction(() => /CDP accepted|failed/.test(document.getElementById('status').textContent), null, {timeout: 60000});
    assert(/CDP accepted/.test(await page.textContent('#status')), 'page: ' + await page.textContent('#status'));
    await page.click('#play');
    await page.screenshot({path: path.join(OUT, 'rtxrepitchgetpitch.png'), fullPage: true});
    assert(!errors.length, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  } finally { await browser.close(); srv.kill(); }
})().catch(e => { console.error('FAIL ' + e.stack); process.exitCode = 1; });
