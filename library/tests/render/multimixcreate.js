// MULTIMIX CREATE render scenarios (tests/render.js): multimix writes the mixfile, newmix multichan plays it.
// `direct` runs the same two commands in cdp-wasm under Node; the page's mixfile (shown in the read-only maquette) must
// equal the one multimix writes directly. afterRender checks the read-only maquette, the order buttons and the hand-over.
const fs = require('fs'), path = require('path');
const assert = require('node:assert/strict');
const wav = name => fs.readFileSync(path.join(__dirname, '..', 'wav', name));
const mixfiles = {};
async function direct(cdp, inputs, argv, sc) {
  const m = await cdp.run('multimix', argv, {inputs, outputs: ['/out.mmx']});
  if (!m.outputs['/out.mmx']) throw Error('multimix failed: ' + (m.stderr + m.stdout).slice(-200));
  mixfiles[sc.name] = new TextDecoder().decode(m.outputs['/out.mmx']);
  const n = await cdp.run('newmix', ['multichan', '/out.mmx', '/out.wav'], {inputs: {...inputs, '/out.mmx': m.outputs['/out.mmx']}, collect: [{prefix: '/out', ext: 'wav'}]});
  return n.outputs['/out.wav'];
}
const sc = (name, mode, sounds, argv, extra = {}) => ({name, mode, sounds, argv: ['create', String(mode), ...sounds, '/out.mmx', ...argv], ...extra});
const list = [
  sc('mode 1: all at zero', 1, ['mono-a.wav', 'stereo.wav'], [], {channels: 2, check: 'basic'}),
  sc('mode 2: end to end', 2, ['mono-a.wav', 'stereo.wav', 'mono-b.wav'], [], {channels: 2}),
  sc('mode 3: timestep', 3, ['mono-a.wav', 'mono-b.wav'], ['0.5'], {parameters: {timestep: .5}, channels: 1}),
  sc('mode 4: narrow and wide pairs, balance above 1', 4, ['mono-a.wav', 'stereo.wav'], ['2'], {parameters: {balance: 2}, channels: 8}),
  sc('mode 5: eight speakers', 5, ['stereo.wav', 'mono-b.wav'], ['1', '0.7', '0.5', '0.3'], {parameters: {wide: .7, rearwide: .5, rear: .3}, channels: 8}),
  sc('mode 6: mono sounds to successive outputs, one twice', 6, ['mono-a.wav', 'mono-b.wav', 'mono-a.wav'], [], {channels: 3, check: 'repeat'}),
  sc('mode 7: wrap round with skip and timestep', 7, ['mono-a.wav', 'mono-b.wav', 'mono-a.wav'], ['4', '2', '-s-1', '-t0.25'],
    {parameters: {ochans: 4, startch: 2, skip: -1, tstep: .25}, channels: 4, check: 'repeat'}),
  sc('mode 8: chosen output count', 8, ['mono-a.wav', 'stereo.wav'], ['6'], {parameters: {ochans: 6}, channels: 6}),
  {name: 'one sound is refused', mode: 1, sounds: ['mono-a.wav'], problem: 'Load two or more sounds: MULTIMIX CREATE needs at least two (CDP: “Insufficient input files”).'},
  {name: 'mode 6 refuses a stereo sound', mode: 6, sounds: ['mono-a.wav', 'stereo.wav'], problem: 'Modes 6 and 7 take mono sounds only.'},
  {name: 'mode 7 start above the output count', mode: 7, sounds: ['mono-a.wav', 'mono-b.wav'], parameters: {ochans: 4, startch: 5}, problem: 'The first output channel must not be above the output count.'}
];

async function prepareInputs({page, scenario}) {
  const unique = [...new Set(scenario.sounds)];
  await page.setInputFiles('#mqSounds', unique.map(n => ({name: n, mimeType: 'audio/wav', buffer: wav(n)})));
  await page.waitForFunction(n => CDP.page.module('maquette').order().length === n, unique.length);
  // repeats: the + button appends a sound once more; then the list is put in the scenario's order with ↑
  for (const n of scenario.sounds.slice(unique.length)) await page.locator('#mqPool tbody tr', {hasText: n}).first().locator('button', {hasText: '+'}).click();
  assert.deepEqual(await page.evaluate(() => CDP.page.module('maquette').order()), scenario.sounds, 'sound order');
  return Object.fromEntries(unique.map(n => ['/' + n, new Uint8Array(wav(n))]));
}

async function afterRender(page, s) {
  const m = await page.evaluate(() => ({text: CDP.page.module('maquette').text, ro: document.getElementById('mqText').readOnly}));
  assert.equal(m.text, mixfiles[s.name], 'the maquette shows the mixfile multimix wrote');
  assert.ok(m.ro, 'mixfile text is read-only');
  const result = await page.evaluate(() => CDP.page.result.channels);
  if (s.channels) assert.equal(result, s.channels, 'output channels');
  const command = await page.textContent('#command');
  assert.ok(command.split('\n').includes('newmix multichan /out.mmx /out.wav'), 'newmix step in the command');
  if (s.check === 'basic') {
    // Read-only: a drag on a block changes nothing; keys do nothing.
    const before = m.text;
    const r = await page.evaluate(() => { const c = document.getElementById('mqCanvas'); c.scrollIntoView({block: 'center'}); const b = c.getBoundingClientRect(); return {x: b.left, y: b.top, g: JSON.parse(c.dataset.geom)}; });
    const b = r.g.blocks.find(x => x.k >= 0);
    await page.mouse.move(r.x + b.x + 10, r.y + b.y + b.h / 2); await page.mouse.down(); await page.mouse.move(r.x + b.x + 80, r.y + b.y + 40, {steps: 4}); await page.mouse.up();
    await page.keyboard.press('Backspace'); await page.keyboard.press('m');
    assert.equal(await page.evaluate(() => CDP.page.module('maquette').text), before, 'read-only maquette');
    assert.match(await page.textContent('#mqInspector'), /CDP wrote this line/);
    // Order: ↓ on the first sound swaps the two in the command.
    await page.locator('#mqPool tbody tr').first().locator('button', {hasText: '↓'}).click();
    assert.deepEqual((await page.evaluate(() => CDP.page.command().argv)).slice(2, 4), ['stereo.wav', 'mono-a.wav'], 'order buttons');
    // Open in NEWMIX MULTICHAN: the new tab receives the mixfile and its sounds.
    const [tab] = await Promise.all([page.context().waitForEvent('page'), page.click('#mqOpen')]);
    await tab.waitForLoadState('load');
    await tab.waitForFunction(() => window.CDP?.page?.module('maquette')?.sounds().length === 2, null, {timeout: 30000});
    assert.equal(await tab.evaluate(() => CDP.page.module('maquette').text), before, 'hand-over: mixfile');
    assert.equal(await tab.evaluate(() => CDP.page.problem()), '', 'hand-over: ready to render');
    await tab.close();
  }
}

module.exports = {program: 'multimix', generator: true, direct, prepareInputs, afterRender, list};
