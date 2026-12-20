// NEWMIX MULTICHAN render scenarios (tests/render.js): the mixfile editor (cdp-lib/maquette.js) with a multichannel mixfile.
// Each scenario loads its sounds through the maquette's file input and sets the mixfile text; the page render is compared
// with a direct cdp-wasm run of the same command, mixfile and sounds. afterRender checks the Space view, the speaker
// routes (add, remove, level drag), the inspector's route buttons and the output channel count.
const fs = require('fs'), path = require('path');
const assert = require('node:assert/strict');
const wav = name => fs.readFileSync(path.join(__dirname, '..', 'wav', name));
const PATH = '/mixfile.mmx', out = '/out.wav';
const sc = (name, mixfile, sounds, extra = {}) => ({name, mixfile, sounds, ...extra});
const list = [
  sc('mono and stereo routes, dB levels, comment line', '4\n; test mix\nmono-a.wav 0 1 1:1 1.0 1:3 -6dB\nstereo.wav 0.5 2 1:2 0.8 2:4 0.8\nmono-b.wav 1 1 1:1 0.5 1:2 0.5\n',
    ['mono-a.wav', 'stereo.wav', 'mono-b.wav'], {argv: ['multichan', PATH, out], channels: 4, check: 'basic'}),
  sc('one output channel', '1\nstereo.wav 0 2 1:1 0.5 2:1 0.5\n', ['stereo.wav'], {argv: ['multichan', PATH, out], channels: 1}),
  sc('eight outputs, unrouted input channel, routes added together', '8\nstereo.wav 0 2 2:8 1 2:7 0.3\nmono-a.wav 0.25 1 1:1 0.5 1:1 0.5\n', ['stereo.wav', 'mono-a.wav'],
    {argv: ['multichan', PATH, out], channels: 8}),
  sc('start, end and attenuation', '2\nmono-a.wav 0 1 1:1 1\nmono-b.wav 0.4 1 1:2 1\n', ['mono-a.wav', 'mono-b.wav'],
    {parameters: {start: .2, end: 1.6, gain: .5}, argv: ['multichan', PATH, out, '-s0.2', '-e1.6', '-g0.5'], channels: 2}),
  sc('silence before the first entry is skipped', '2\nmono-b.wav 1.25 1 1:2 1\n', ['mono-b.wav'], {argv: ['multichan', PATH, out], check: 'silence'}),
  sc('speaker and inspector edits', '4\nmono-a.wav 0 1 1:1 1.0\nstereo.wav 0.5 2 1:2 1.0 2:3 1.0\n', ['mono-a.wav', 'stereo.wav'],
    {argv: ['multichan', PATH, out], channels: 4, check: 'edit'}),
  sc('a route beyond the outputs is refused', '4\nmono-a.wav 0 1 1:5 1\n', ['mono-a.wav'], {problem: 'Mixfile line 2: route 1:5 goes to output 5, the mixfile has 4.'}),
  sc('a negative level is refused', '4\nmono-a.wav 0 1 1:1 -0.5\n', ['mono-a.wav'], {problem: 'Mixfile line 2: newmix refuses a negative level (-0.5, NEWMIX-001).'}),
  sc('a standard mixfile is refused', 'mono-a.wav 0 1 1.0 0\n', ['mono-a.wav'], {problem: /Mixfile line 1: the first line of a multichannel mixfile is the output channel count/}),
  sc('a route without a level is refused (manual example)', '8\nstereo.wav 0 2 1:5 0.25 2:6\n', ['stereo.wav'], {problem: /Mixfile line 2: a multichannel line is name time chans, then pairs in:out level/}),
  sc('a missing sound is refused', '4\nmono-a.wav 0 1 1:1 1\nkick.wav 1 1 1:2 1\n', ['mono-a.wav'], {problem: 'Load the sound the mixfile names: kick.wav.'})
];

async function prepareInputs({page, scenario}) {
  await page.setInputFiles('#mqSounds', scenario.sounds.map(n => ({name: n, mimeType: 'audio/wav', buffer: wav(n)})));
  await page.waitForFunction(n => CDP.page.module('maquette').sounds().length === n, scenario.sounds.length);
  await page.evaluate(t => CDP.page.module('maquette').setText(t), scenario.mixfile);
  return Object.fromEntries(scenario.sounds.map(n => ['/' + n, new Uint8Array(wav(n))]));
}

const geom = (page, id) => page.evaluate(id => { const c = document.getElementById(id); c.scrollIntoView({block: 'center'}); const r = c.getBoundingClientRect(); return {x: r.left, y: r.top, g: JSON.parse(c.dataset.geom)}; }, id);
const lines = page => page.evaluate(() => CDP.page.module('maquette').text.split('\n'));

async function afterRender(page, s) {
  const sent = await page.evaluate(() => CDP.page.command().tables['/mixfile.mmx']);
  assert.equal(sent, s.mixfile, 'mixfile sent to CDP');
  const result = await page.evaluate(() => ({channels: CDP.page.result.channels, d: CDP.page.result.d}));
  if (s.channels) assert.equal(result.channels, s.channels, 'output channels');
  assert.equal(await page.evaluate(() => CDP.page.module('maquette').outputChannels()), result.channels, 'predicted output channels');
  assert.equal(await page.locator('#mqTest, #mqLevel').count(), 0, 'no submix Test / Get level for a multichannel mixfile');
  if (s.check === 'silence') assert.ok(Math.abs(result.d - await page.evaluate(() => CDP.page.module('maquette').duration()) + 1.25) < .01, 'output starts at the first entry: ' + result.d);
  if (s.check === 'basic') {
    // Space view: one strip per route, at its output channel's row.
    const g = (await geom(page, 'mqCanvas')).g;
    assert.equal(g.view, 'space');
    assert.equal(g.blocks.filter(b => b.k >= 0).length, 6, 'six routes, six strips');
    const sound = await page.locator('#mqPool').innerText();
    assert.ok(/stereo\.wav/.test(sound) && /\d+-bit/.test(sound), 'sound table');
    assert.deepEqual(await page.evaluate(() => CDP.page.module('maquette').zip().files), ['mixfile.mmx', 'mono-a.wav', 'stereo.wav', 'mono-b.wav', 'README.txt'], 'ZIP files');
    // Output channel count: 6 rewrites the first line; 2 refuses routes to 3 and 4; undo restores.
    await page.fill('#mqOuts', '6'); await page.press('#mqOuts', 'Enter');
    assert.equal((await lines(page))[0], '6', 'first line = output count');
    await page.fill('#mqOuts', '2'); await page.press('#mqOuts', 'Enter');
    assert.match(await page.evaluate(() => CDP.page.module('maquette').doc.items.find(i => i.kind === 'bad')?.error || ''), /goes to output 3, the mixfile has 2/);
    await page.evaluate(() => { CDP.page.module('maquette').undo(); CDP.page.module('maquette').undo(); });
    assert.equal((await lines(page))[0], '4', 'undo restores the output count');
  }
  if (s.check === 'edit') {
    const ids = await page.evaluate(() => CDP.page.module('maquette').doc.items.filter(i => i.entry).map(i => i.id));
    await page.evaluate(id => CDP.page.module('maquette').select([id]), ids[1]);   // the stereo line
    let sp = await geom(page, 'mqSpeakers');
    const at = o => sp.g.find(p => p.out === o);
    // Input 1 is chosen: clicking speaker 4 adds route 1:4, clicking it again removes it.
    await page.mouse.click(sp.x + at(4).x, sp.y + at(4).y);
    assert.equal((await lines(page))[2], 'stereo.wav 0.5 2 1:2 1.0 2:3 1.0 1:4 1.0', 'click adds a route');
    sp = await geom(page, 'mqSpeakers');
    await page.mouse.click(sp.x + at(4).x, sp.y + at(4).y);
    assert.equal((await lines(page))[2], 'stereo.wav 0.5 2 1:2 1.0 2:3 1.0', 'click again removes it');
    // Input 2: drag speaker 3 down by 24 px = −6 dB.
    await page.locator('.mq-in input[value="1"]').check();
    sp = await geom(page, 'mqSpeakers');
    await page.mouse.move(sp.x + at(3).x, sp.y + at(3).y); await page.mouse.down();
    await page.mouse.move(sp.x + at(3).x, sp.y + at(3).y + 24, {steps: 4}); await page.mouse.up();
    const w = (await lines(page))[2].split(' ');
    assert.ok(Math.abs(Number(w[6]) - .5012) < .01, 'level about −6 dB: ' + w.join(' '));
    // Inspector: Add route (input 2 to the first output it does not reach), then Remove it.
    await page.getByRole('button', {name: 'Add route'}).click();
    assert.match((await lines(page))[2], / 2:1 1\.0$/, 'Add route');
    await page.locator('#mqInspector button', {hasText: 'Remove'}).last().click();
    assert.doesNotMatch((await lines(page))[2], / 2:1 /, 'Remove route');
    // Click on the circle halfway between speakers 3 and 4: input 2's routes become 2:3 and 2:4 at equal power.
    sp = await geom(page, 'mqSpeakers');
    const cx = sp.g.reduce((t, p) => t + p.x, 0) / sp.g.length, cy = sp.g.reduce((t, p) => t + p.y, 0) / sp.g.length, rad = Math.hypot(at(1).x - cx, at(1).y - cy), ang = 2.5 / 4 * 2 * Math.PI - Math.PI / 2;
    await page.mouse.click(sp.x + cx + rad * Math.cos(ang), sp.y + cy + rad * Math.sin(ang));
    assert.equal((await lines(page))[2], 'stereo.wav 0.5 2 1:2 1.0 2:3 0.7071 2:4 0.7071', 'place between speakers');
    // The last route of a line cannot be removed.
    await page.evaluate(id => CDP.page.module('maquette').select([id]), ids[0]);
    assert.ok(await page.locator('#mqInspector button', {hasText: 'Remove'}).first().isDisabled(), 'last route stays');
    // Space view: drag the mono line's strip down one row: route 1:1 becomes 1:2.
    const r = await geom(page, 'mqCanvas'), b = r.g.blocks.find(x => x.id === ids[0] && x.k === 0), row = r.g.ph / 4;
    await page.mouse.move(r.x + b.x + 10, r.y + b.y + b.h / 2); await page.mouse.down();
    await page.mouse.move(r.x + b.x + 10, r.y + b.y + b.h / 2 + row, {steps: 5}); await page.mouse.up();
    assert.equal((await lines(page))[1], 'mono-a.wav 0 1 1:2 1.0', 'Space drag changes the output');
  }
}

module.exports = {program: 'newmix', generator: true, prepareInputs, afterRender, list};
