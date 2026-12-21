// Ordered additions/replacements: exercise the separate file picker and queue controls.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const H = require('./submix-rewrite-helpers');
const a = 'mono-a.wav', b = 'mono-b.wav', stereoName = 'stereo.wav';
const original = '; comment\nmono-a.wav 0 1 1 L\n;mono-b.wav 0.1 1 1 C\nmono-b.wav 0.3 1 -3dB R\nstereo.wav 0.5 2 0.8 L 0.6 R\n';
const wav = name => fs.readFileSync(path.join(__dirname, '..', 'wav', name));
function extraBytes(f) {
  if (f.channels === 3) {
    const n = 256, data = Buffer.alloc(44 + n * 6);
    data.write('RIFF', 0); data.writeUInt32LE(data.length - 8, 4); data.write('WAVEfmt ', 8); data.writeUInt32LE(16, 16);
    data.writeUInt16LE(1, 20); data.writeUInt16LE(3, 22); data.writeUInt32LE(44100, 24); data.writeUInt32LE(44100 * 6, 28);
    data.writeUInt16LE(6, 32); data.writeUInt16LE(16, 34); data.write('data', 36); data.writeUInt32LE(n * 6, 40);
    return data;
  }
  const bytes = wav(f.file);
  if (f.rate) { bytes.writeUInt32LE(f.rate, 24); bytes.writeUInt32LE(f.rate * bytes.readUInt16LE(32), 28); }
  return bytes;
}
async function prepareInputs(args) {
  const assets = await H.prepareInputs(args), {page, scenario: s} = args;
  for (const name of s.queue || []) await page.locator('#mqPool button[data-queue-extra="' + name + '"]').click();
  if (s.extraFiles?.length) {
    const files = s.extraFiles.map(f => ({name: f.name, mimeType: 'audio/wav', buffer: extraBytes(f)}));
    const count = await page.evaluate(() => CDP.page.module('maquette').sounds().length);
    await page.setInputFiles('#mqExtraSounds', files);
    await page.waitForFunction(n => CDP.page.module('maquette').sounds().length === n, count + files.length);
    const names = await page.evaluate(n => CDP.page.module('maquette').sounds().slice(-n).map(s => s.name), files.length);
    names.forEach((name, i) => assets['/' + name] = new Uint8Array(files[i].buffer));
  }
  if (s.moveUp !== undefined) await page.locator('#mqExtras tr[data-extra-index="' + s.moveUp + '"] button[title="Move up"]').click();
  if (s.remove !== undefined) await page.locator('#mqExtras tr[data-extra-index="' + s.remove + '"] button[title="Remove from this list only"]').click();
  if (s.clear) await page.getByRole('button', {name: 'Clear list', exact: true}).click();
  if (s.savedExtras) await page.evaluate(names => { const p = CDP.page.preset(); p.maquette.extraNames = names; CDP.page.restore(p); }, s.savedExtras);
  if (s.extraOrder) {
    const before = await page.evaluate(() => CDP.page.module('maquette').extraNames());
    assert.deepEqual(before, s.extraOrder);
    // Recall a preset without losing command order, duplicate names or line assignments.
    const recalled = await page.evaluate(() => { const p = CDP.page.preset(); CDP.page.restore(p); return CDP.page.module('maquette').extraNames(); });
    assert.deepEqual(recalled, s.extraOrder);
    const visible = await page.locator('#mqExtras tr[data-extra-index] td:nth-child(2)').allTextContents();
    assert.deepEqual(visible, s.extraOrder);
  }
  if (s.assignments) {
    const labels = await page.locator('#mqLines td[data-model-line]:not([data-model-line="—"])').allTextContents();
    assert.deepEqual(labels, s.assignments);
  }
  return assets;
}
const config = scenarios => H.config({prepareInputs, ...scenarios});
module.exports = {...H, config, original, a, b, stereoName, extraBytes};
