// Test helpers for standard mixfile-writing SUBMIX pages. The runner compares native file text byte for byte.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const out = '/out.mix', mix = '/mixfile.mix', list = '/list.txt';
const wav = name => fs.readFileSync(path.join(__dirname, '..', 'wav', name));
async function prepareInputs({page, scenario: s}) {
  if (s.parameters?.inputKind === 1) await page.evaluate(() => {
    const p = CDP.page.preset(); p.parameters.inputKind = 1; CDP.page.restore(p);
  });
  const fixtures = (s.sounds || ['mono-a.wav', 'stereo.wav']).map(x => Array.isArray(x) ? {file: x[0], name: x[1]} : {file: x, name: x});
  if (fixtures.length) {
    await page.setInputFiles('#mqSounds', fixtures.map(f => ({name: f.name, mimeType: 'audio/wav', buffer: wav(f.file)})));
    await page.waitForFunction(n => CDP.page.module('maquette').sounds().length === n, fixtures.length);
  }
  const names = await page.evaluate(() => CDP.page.module('maquette').sounds().map(s => s.name));
  await page.evaluate(s => {
    const m = CDP.page.module('maquette');
    if (s.mixfile !== undefined) m.setText(s.mixfile);
    if (s.order) s.order.forEach((name, i) => m.reorderSound(name, i));
    if (s.search) for (const [name, pair] of Object.entries(s.search)) m.setSearchTimes(name, ...pair);
    if (s.grid !== undefined) CDP.page.module('grid').setText(s.grid);
  }, s);
  return Object.fromEntries(fixtures.map((f, i) => ['/' + names[i], new Uint8Array(wav(f.file))]));
}
async function afterRender(page, s) {
  const result = await page.evaluate(() => {
    const m = CDP.page.module('maquette'), text = CDP.page.module('textResult').text;
    const doc = CDP.mixfile.parse(text);
    return {text, outputText: m.outputText, roundTrip: CDP.mixfile.write(doc),
      bad: doc.items.filter(i => i.kind === 'bad').map(i => i.error),
      entries: doc.items.filter(i => i.kind === 'entry').map(i => i.entry),
      outputNames: m.outputZip()?.files, outputVisible: !document.querySelector('.mq-output').hidden,
      outputBlocks: m.outputDoc?.items.filter(i => i.kind === 'entry').length,
      ordered: m.orderedNames(), markers: m.gridMarkers()};
  });
  assert.equal(result.outputText, result.text, 'maquette displays the exact native mixfile');
  assert.equal(result.roundTrip, result.text, 'mixfile round trip');
  assert.deepEqual(result.bad, [], 'output is a valid standard mixfile');
  assert.equal(result.outputVisible, true);
  assert.equal(result.outputBlocks, result.entries.length);
  for (const e of result.entries) {
    assert.ok(!e.name.includes('/'), 'bare output sound name');
    assert.ok(result.outputNames.includes(e.name), 'ZIP contains referenced sound ' + e.name);
  }
  if (s.expectedNames) assert.deepEqual(result.entries.map(e => e.name), s.expectedNames);
  if (s.times) assert.deepEqual(result.entries.map(e => e.time), s.times);
  if (s.pans) assert.deepEqual(result.entries.map(e => e.strips[0].pan), s.pans);
  if (s.markers) assert.deepEqual(result.markers, s.markers);
  if (s.order) assert.deepEqual(result.ordered, s.order);
  if (s.openInMix) await openInMix(page);
}
// Open in SUBMIX MIX: the new tab holds the exact mixfile and the same sound bytes, and renders with no further loading.
async function openInMix(page) {
  const sent = await page.evaluate(() => {
    const m = CDP.page.module('maquette'), names = new Set(m.outputDoc.items.filter(i => i.kind === 'entry').map(i => i.entry.name)), files = CDP.page.module('maquette').inputFiles();
    return {text: m.outputText, sounds: Object.entries(files).filter(([k]) => names.has(k.slice(1))).map(([k, b]) => [k, b.length, b.reduce((h, v) => (h * 31 + v) | 0, 0)]).sort()};
  });
  const [tab] = await Promise.all([page.context().waitForEvent('page'), page.click('#mqOpenMix')]);
  await tab.waitForLoadState('load');
  await tab.waitForFunction(n => window.CDP?.page?.module('maquette')?.sounds().length === n && CDP.page.module('maquette').text, sent.sounds.length, {timeout: 30000});
  const got = await tab.evaluate(() => ({text: CDP.page.module('maquette').text, problem: CDP.page.problem(), status: document.getElementById('mqStatus').textContent,
    sounds: Object.entries(CDP.page.module('maquette').inputFiles()).map(([k, b]) => [k, b.length, b.reduce((h, v) => (h * 31 + v) | 0, 0)]).sort()}));
  assert.equal(got.text, sent.text, 'hand-over: exact mixfile');
  assert.deepEqual(got.sounds, sent.sounds, 'hand-over: same sound bytes');
  assert.equal(got.problem, '', 'hand-over: ready to render');
  assert.match(got.status, /Mixfile and sounds handed over from SUBMIX [A-Z]+\./);
  await tab.click('#render');
  await tab.waitForFunction(() => /^(Rendered|Render failed)/.test(document.getElementById('status').textContent), null, {timeout: 60000});
  assert.match(await tab.textContent('#status'), /^Rendered/, 'hand-over: renders');
  await tab.close();
}
const config = scenarios => ({program: 'submix', generator: true, textOutput: out, prepareInputs, afterRender, ...scenarios});
module.exports = {out, mix, list, config, prepareInputs, afterRender, openInMix};
