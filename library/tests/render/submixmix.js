// SUBMIX MIX render scenarios (tests/render.js): the mixfile editor (cdp-lib/maquette.js).
// Each scenario loads its sounds through the maquette's own file input and sets the mixfile text; the page render is
// compared with a direct cdp-wasm run of the same command, mixfile (table) and sounds (assets). afterRender checks the
// mixfile round trip, the editor's edits (drag, mute, inspector) and the ZIP names.
const fs = require('fs'), path = require('path');
const assert = require('node:assert/strict');
const wav = name => fs.readFileSync(path.join(__dirname, '..', 'wav', name));
const PATH = '/mixfile.mix', out = '/out.wav';
// Mixfiles as CDP's own processes write them (cdp-wasm 0.7.0): DUMMY 2, SYNC 1, TIMEWARP 1, ATTENUATE, SPACEWARP 5.
// The parser must write each one back unchanged.
const ROUND_TRIP = [
  '/a.wav 0.0000  1  1.0  C\n/b.wav 0.5000  2  1.0  L  1.0  R\n',
  'a.wav 0.00000   1  1.0  C\nb.wav 0.00000   2  1.0  L  1.0  R\n',
  '/a.wav 0.00000 1 -3dB 0.5  \n/b.wav 0.30000 2 1    -1   0.8 1 \n/a.wav 1.25000 1 0.5  -0.2 \n',
  '/b.wav 0.3  2 0.5000 -1   0.4000 1 \n/a.wav 0    1 0.3540 0.5  \n/a.wav 1.25 1 0.2500 -0.2 \n',
  '; my comment\r\n/b.wav 0.3  2 1    -0.7156 0.8 -0.7156 \r\n\r\n;/a.wav 0    1 -3dB 0.7145  \r\n/a.wav 1.25 1 0.5  0.0451'
];
// Multichannel mixfiles (MULTIMIX CREATE 4, TANGENT): parsed with the multichannel format, written back unchanged.
const ROUND_TRIP_MULTI = [
  '8\n/a.wav 0.0000  1  1:1  1.0000  1:8  0.5000  1:2  1.0000  1:3  0.5000\n/b.wav 0.0000  2  1:1  1.0000  1:8  0.5000  2:2  1.0000  2:3  0.5000\n',
  '8\n; comment\n/in.wav 0.0000 1 1:1 0.900000 1:2 0.100000\n'
];
const sc = (name, mixfile, sounds, extra = {}) => ({name, mixfile, sounds, ...extra});
const list = [
  sc('mono and stereo, pans and dB levels, comment line', '; test mix\nmono-a.wav 0 1 -3dB -0.5\nstereo.wav 0.75 2 0.8 L 0.6 0.3\nmono-b.wav 1.5 1 1.0 0.9\n',
    ['mono-a.wav', 'stereo.wav', 'mono-b.wav'], {argv: ['mix', PATH, out], check: 'basic'}),
  sc('mono sounds without pan give a mono output', 'mono-a.wav 0 1 1.0\nmono-b.wav 0.5 1 0.7\n', ['mono-a.wav', 'mono-b.wav'], {argv: ['mix', PATH, out], channels: 1}),
  sc('all options: start, end, attenuation, alternative algorithm', 'mono-a.wav 0 1 1 -1\nmono-b.wav 0.4 1 1 1\n', ['mono-a.wav', 'mono-b.wav'],
    {parameters: {start: .2, end: 1.6, gain: .5, alt: true}, argv: ['mix', PATH, out, '-s0.2', '-e1.6', '-g0.5', '-a']}),
  sc('silence before the first entry is skipped', 'mono-b.wav 1.25 1 1 0\n', ['mono-b.wav'], {argv: ['mix', PATH, out], check: 'silence'}),
  sc('right-channel pan C is 0.5 (SUBMIX-011)', 'stereo.wav 0 2 1 L 1 C\n', ['stereo.wav'], {argv: ['mix', PATH, out], check: 'submix011'}),
  sc('drag, mute and inspector edits', 'mono-a.wav 0 1 1.0 0\nmono-b.wav 0.5 1 1.0 C\nstereo.wav 1 2 1.0 L 1.0 R\n', ['mono-a.wav', 'mono-b.wav', 'stereo.wav'],
    {argv: ['mix', PATH, out], check: 'edit'}),
  sc('file names with spaces get CDP names', 'my_sound.wav 0 1 1 0\n', [['mono-a.wav', 'my sound.wav']], {argv: ['mix', PATH, out], check: 'names'}),
  sc('a missing sound is refused', 'mono-a.wav 0 1 1 0\nkick.wav 1 1 1 0\n', ['mono-a.wav'], {problem: 'Load the sound the mixfile names: kick.wav.'}),
  sc('a negative level is refused', 'mono-a.wav 0 1 -0.5 0\n', ['mono-a.wav'], {problem: 'Mixfile line 1: SUBMIX refuses a negative level (-0.5).'}),
  sc('a multichannel mixfile is refused', '8\nmono-a.wav 0 1 1:1 1\n', ['mono-a.wav'], {problem: /Mixfile line 1: this is a multichannel mixfile/}),
  sc('channel count must match the sound', 'stereo.wav 0 1 1 0\n', ['stereo.wav'], {problem: 'Mixfile line 1: stereo.wav has 2 channels, the line says 1.'}),
  sc('every line muted', ';mono-a.wav 0 1 1 0\n', ['mono-a.wav'], {problem: 'Every line is muted: unmute a line to render.'}),
  sc('end before start', 'mono-a.wav 0 1 1 0\n', ['mono-a.wav'], {parameters: {start: 1, end: .5}, problem: 'Mix end (-e) must be after the mix start (-s): CDP stops with “Mix starts after it ends”.'})
];

async function prepareInputs({page, scenario}) {
  const files = scenario.sounds.map(s => Array.isArray(s) ? {file: s[0], name: s[1]} : {file: s, name: s});
  await page.setInputFiles('#mqSounds', files.map(f => ({name: f.name, mimeType: 'audio/wav', buffer: wav(f.file)})));
  await page.waitForFunction(n => CDP.page.module('maquette').sounds().length === n, files.length);
  await page.evaluate(t => CDP.page.module('maquette').setText(t), scenario.mixfile);
  const names = await page.evaluate(() => CDP.page.module('maquette').sounds().map(s => s.name));
  return Object.fromEntries(files.map((f, i) => ['/' + names[i], new Uint8Array(wav(f.file))]));
}

const geom = page => page.evaluate(() => { const c = document.getElementById('mqCanvas'); c.scrollIntoView({block: 'center'}); const r = c.getBoundingClientRect(); return {x: r.left, y: r.top, g: JSON.parse(c.dataset.geom)}; });

async function afterRender(page, s) {
  const M = () => page.evaluate(() => { const m = CDP.page.module('maquette'); return {text: m.text, duration: m.duration(), channels: m.outputChannels()}; });
  // The page sends the mixfile exactly as written.
  const sent = await page.evaluate(() => CDP.page.command().tables['/mixfile.mix']);
  assert.equal(sent, s.mixfile, 'mixfile sent to CDP');
  // Round trip: CDP-written mixfiles come back unchanged.
  for (const t of ROUND_TRIP) assert.equal(await page.evaluate(t => CDP.mixfile.write(CDP.mixfile.parse(t)), t), t, 'round trip');
  for (const t of ROUND_TRIP_MULTI) {
    const r = await page.evaluate(t => { const d = CDP.mixfile.parse(t, 'multichannel'); return {text: CDP.mixfile.write(d), out: d.outChans, bad: d.items.filter(i => i.kind === 'bad').length, routes: d.items.filter(i => i.entry).map(i => i.entry.strips.length)}; }, t);
    assert.equal(r.text, t, 'multichannel round trip'); assert.equal(r.out, 8); assert.equal(r.bad, 0, 'multichannel lines read');
  }
  const result = await page.evaluate(() => ({channels: CDP.page.result.channels, d: CDP.page.result.d}));
  if (s.channels) assert.equal(result.channels, s.channels, 'output channels');
  assert.equal((await M()).channels, result.channels, 'predicted output channels');
  if (s.check === 'basic') {
    await page.click('#mqTest');
    await page.waitForFunction(() => /MIX SYNTAX IS CORRECT/.test(document.getElementById('mqCheck').textContent), null, {timeout: 60000});
    await page.click('#mqLevel');
    await page.waitForFunction(() => /MAX SAMPLE/.test(document.getElementById('mqCheck').textContent), null, {timeout: 60000});
    const use = page.locator('#mqCheck button');
    if (await use.count()) { const want = Number((await use.textContent()).match(/Use ([\d.]+)/)[1]); await use.click(); assert.equal(await page.evaluate(() => CDP.page.state.gain), want, 'Get level suggestion sets -g'); }
    for (const v of ['wave', 'spectrum', 'none']) await page.evaluate(v => { const sel = document.querySelector('.maquette select'); sel.value = v; sel.onchange(); }, v);
    await page.evaluate(() => CDP.page.module('maquette').setView('free'));
    assert.ok((await geom(page)).g.blocks.every(b => b.k === -1), 'Free view: one block per line');
    await page.evaluate(() => { const m = CDP.page.module('maquette'); m.setView('pan'); const sel = document.querySelector('.maquette select'); sel.value = 'wave'; sel.onchange(); });
    // Sounds table: channels, sample rate and format of each loaded sound.
    const pool = await page.locator('#mqPool').innerText();
    assert.ok(/stereo\.wav/.test(pool) && /44100|48000/.test(pool) && /\d+-bit/.test(pool), 'sound table shows rate and format: ' + pool);
    // Lines table: a click selects the block and brings it forward; it stays in front after the selection is cleared.
    const ids = await page.evaluate(() => CDP.page.module('maquette').doc.items.filter(i => i.entry).map(i => i.id));
    await page.click(`#mqLines tr[data-id="${ids[0]}"]`); await page.click(`#mqLines tr[data-id="${ids[1]}"]`);
    assert.equal(await page.locator('#mqLines tr.on').count(), 1, 'one row selected');
    assert.equal(await page.locator('#mqLines tr.on').getAttribute('data-id'), String(ids[1]), 'clicked row selected');
    await page.evaluate(() => CDP.page.module('maquette').select([]));
    let order = [...new Set((await geom(page)).g.blocks.map(b => b.id))];
    assert.deepEqual(order.slice(-2), [ids[0], ids[1]], 'rows clicked last are drawn in front: ' + order);
    // Vertical zoom: Height + doubles the blocks' height, Fit puts every block in view, the left margin scrolls.
    const h0 = (await geom(page)).g.blocks.find(b => b.k >= 0).h;
    await page.locator('.mq-vzoom button', {hasText: '+'}).click();
    let g = (await geom(page)).g;
    assert.ok(Math.abs(g.u1 - g.u0 - .5) < 1e-9 && g.blocks.find(b => b.k >= 0).h > h0 * 1.5, 'Height + zooms in: ' + JSON.stringify([g.u0, g.u1]));
    await page.click('#mqFitHeight'); g = (await geom(page)).g;
    assert.ok(g.u1 - g.u0 < 1 && g.blocks.every(b => b.y >= g.t - 1 && b.y + b.h <= g.t + g.ph + 1), 'Fit shows every block');
    const r0 = await geom(page), u0 = r0.g.u0;
    await page.mouse.move(r0.x + 20, r0.y + r0.g.t + r0.g.ph / 2); await page.mouse.down(); await page.mouse.move(r0.x + 20, r0.y + r0.g.t + r0.g.ph / 2 - 40, {steps: 3}); await page.mouse.up();
    assert.ok((await geom(page)).g.u0 !== u0 || u0 === 0, 'left margin drag scrolls');
    await page.evaluate(() => CDP.page.module('maquette').setYZoom(0, 1));
    assert.equal(await page.evaluate(() => CDP.page.module('maquette').yzoom()), null, 'full height');
  }
  if (s.check === 'silence') assert.ok(Math.abs(result.d - (await M()).duration + 1.25) < .01, 'output starts at the first entry: ' + result.d);
  if (s.check === 'submix011') {
    const strips = await page.evaluate(() => CDP.page.module('maquette').doc.items[0].entry.strips.map(x => x.pan));
    assert.deepEqual(strips, [-1, .5], 'right C read as 0.5');
  }
  if (s.check === 'names') {
    const z = await page.evaluate(() => CDP.page.module('maquette').zip().files);
    assert.deepEqual(z, ['mixfile.mix', 'my_sound.wav', 'README.txt'], 'ZIP files');
  }
  if (s.check === 'basic' || s.check === 'edit') {
    // Pan view: drag the first block right by 0.5 s and up; only that line changes.
    const before = (await M()).text.split('\n');
    let r = await geom(page);
    const b = r.g.blocks.find(x => x.k === 0 && x.id === r.g.blocks[0].id), first = await page.evaluate(id => CDP.page.module('maquette').doc.items.findIndex(i => i.id === id), b.id);
    const px = .5 / (r.g.t1 - r.g.t0) * r.g.pw;
    await page.mouse.move(r.x + b.x + 10, r.y + b.y + b.h / 2); await page.mouse.down();
    await page.mouse.move(r.x + b.x + 10 + px, r.y + b.y + b.h / 2 - 20, {steps: 5}); await page.mouse.up();
    const after = (await M()).text.split('\n');
    after.forEach((l, i) => { if (i !== first) assert.equal(l, before[i], 'untouched line ' + i); });
    const words = after[first].trim().split(/\s+/), old = before[first].trim().split(/\s+/);
    assert.ok(Math.abs(Number(words[1]) - Number(old[1]) - .5) < .02, 'time moved by 0.5 s: ' + after[first]);
    if (s.check === 'edit') {
      // Mute with M, undo with ⌘Z / Ctrl-Z.
      await page.keyboard.press('m');
      assert.ok((await M()).text.split('\n')[first].startsWith(';'), 'muted line starts with ;');
      await page.keyboard.press('Control+z');
      assert.equal((await M()).text.split('\n')[first], after[first], 'undo restores the line');
      // Inspector: type a dB level for the selected line.
      const level = page.getByRole('textbox', {name: 'Level (gain or dB, 0 or more)'}).first();
      await level.fill('-6dB'); await level.press('Enter');
      assert.equal((await M()).text.split('\n')[first].trim().split(/\s+/)[3], '-6dB', 'level written as typed');
      // Level view: drag the stereo block's connector down by about 6 dB: both channel levels change.
      await page.evaluate(() => CDP.page.module('maquette').setView('level'));
      r = await geom(page);
      const stereoId = await page.evaluate(() => CDP.page.module('maquette').doc.items[2].id);
      const conn = r.g.blocks.find(x => x.id === stereoId && x.k === -1);
      const dy = r.g.ph * 6 / 72;
      await page.mouse.move(r.x + conn.x + conn.w / 2, r.y + conn.y + conn.h / 2); await page.mouse.down();
      await page.mouse.move(r.x + conn.x + conn.w / 2, r.y + conn.y + conn.h / 2 + dy, {steps: 5}); await page.mouse.up();
      const st = (await M()).text.split('\n')[2].trim().split(/\s+/);
      assert.ok(Math.abs(Number(st[3]) - .5012) < .03 && Math.abs(Number(st[5]) - .5012) < .03, 'both levels about −6 dB: ' + st.join(' '));
    }
  }
}

module.exports = {program: 'submix', generator: true, prepareInputs, afterRender, list};
