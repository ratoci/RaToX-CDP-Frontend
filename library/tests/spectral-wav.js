// The shared check of every page whose source can be a WAV (CDP.wavInput), run by render.js after the page's own scenarios:
//   1. load a WAV (24 bit) as the source: the page analyses it, and the file equals the same chain run directly in cdp-wasm,
//   2. load another WAV (16 bit) into every second input that takes one, and render with the page's initial settings
//      (a page that refuses its initial settings or needs a text file reports the reason),
//   3. when the result is an analysis: the file saved in the other container has the header and frames CDP writes, and the
//      page resynthesises the result to a WAV.
// spectralWav(page, cdp, chunks) → '' or a note; throws when something is wrong.
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
// The first part of a test sound: the analysis files stay small, so the check is quick.
function wav(name, seconds) {
  const b = fs.readFileSync(path.join(__dirname, 'wav', name));
  let at = 12, width; while (b.toString('latin1', at, at + 4) !== 'data') { if (b.toString('latin1', at, at + 4) === 'fmt ') width = b.readUInt32LE(at + 16); at += 8 + b.readUInt32LE(at + 4) + (b.readUInt32LE(at + 4) & 1); }
  const size = Math.min(b.readUInt32LE(at + 4), Math.round(width * seconds / 12) * 12), out = Buffer.from(b.subarray(0, at + 8 + size));
  out.writeUInt32LE(size, at + 4); out.writeUInt32LE(out.length - 8, 4);
  return {name, mimeType: 'audio/wav', buffer: out};
}
const first = () => wav('vox01.wav', .5), other = () => wav('mono-b.wav', .6);
const POINTS = 512;

async function save(page, selector) {
  const [file] = await Promise.all([page.waitForEvent('download', {timeout: 60000}), page.click(selector)]);
  return {name: file.suggestedFilename(), bytes: fs.readFileSync(await file.path())};
}
async function direct(cdp, program, argv, inputs, out) {
  const r = await cdp.run(program, argv, {inputs, outputs: [out]});
  assert.ok(r.outputs[out]?.length, program + ' ' + argv.join(' ') + ' wrote nothing: ' + (r.stdout + r.stderr).slice(-200));
  return r.outputs[out];
}
// DATE is the time of writing: it cannot be equal.
const header = c => c && c.toString('latin1').replace(/DATE\n[a-f\d]+/i, 'DATE');

module.exports = async function spectralWav(page, cdp, chunks) {
  await page.evaluate(() => { window.madeFiles = []; const make = CDP.wavAnalysis.make;
    CDP.wavAnalysis.make = async (kind, ...a) => { const r = await make(kind, ...a); madeFiles.push([kind, Array.from(r.bytes)]); return r; }; });
  await page.selectOption('#wavPoints', String(POINTS));
  await page.setInputFiles('#file', first());
  await page.waitForFunction(() => /made from vox01\.wav/.test(document.getElementById('srcinfo').textContent) || document.getElementById('filemsg').textContent && !/^Analysing/.test(document.getElementById('filemsg').textContent), null, {timeout: 60000});
  assert.equal(await page.textContent('#filemsg'), '');
  const [made, bytes] = await page.evaluate(() => madeFiles[0]);
  const ana = await direct(cdp, 'pvoc', ['anal', '1', '/in.wav', '/x.ana', '-c' + POINTS], {'/in.wav': new Uint8Array(first().buffer)}, '/x.ana');
  const expected = made === 'analysis' ? ana : made === 'pitch' ? await direct(cdp, 'repitch', ['getpitch', '1', '/x.ana', '/y.ana', '/x.frq'], {'/x.ana': ana}, '/x.frq')
    : await direct(cdp, 'formants', ['get', '/x.ana', '/x.for', '-f4'], {'/x.ana': ana}, '/x.for');
  assert.ok(chunks(bytes).data.equals(chunks(expected).data), 'the ' + made + ' file differs from the direct chain');

  // Another analysis setting makes the source again.
  await page.selectOption('#wavOverlap', '2');
  await page.waitForFunction(() => /-o2/.test(document.getElementById('srcinfo').textContent), null, {timeout: 60000});
  const second = page.locator('[id^="lsLoad"], #formantReference, #combineInput2');
  for (let i = 0; i < await second.count(); i++) await second.nth(i).setInputFiles(other());
  await page.waitForFunction(() => !/Analysing/.test(document.body.innerText), null, {timeout: 60000});
  await page.waitForTimeout(100);
  const problem = await page.evaluate(() => CDP.page.problem());
  if (problem) return 'not rendered: ' + problem;
  await page.click('#render');
  await page.waitForFunction(() => /^(Rendered|Render failed|Prepared)/.test(document.getElementById('status').textContent), null, {timeout: 120000});
  const status = await page.textContent('#status');
  if (!/^Rendered/.test(status)) return status;
  const swap = page.locator('#analysisSaveOther');
  if (!await swap.count() || !await swap.isVisible()) return '';

  const native = await save(page, '#analysisSave'), swapped = await save(page, '#analysisSaveOther');
  const from = native.name.split('.').pop(), to = swapped.name.split('.').pop();
  assert.deepEqual([from, to].sort(), ['ana', 'pvx']);
  assert.ok(chunks(swapped.bytes).data.equals(chunks(native.bytes).data), 'the frames changed with the container');
  // BLUR BLUR over one window copies the frames, so CDP writes the header to compare with.
  const cdpCopy = chunks(await direct(cdp, 'blur', ['blur', '/i.' + from, '/o.' + to, '1'], {['/i.' + from]: new Uint8Array(native.bytes)}, '/o.' + to)), ours = chunks(swapped.bytes);
  assert.deepEqual(Object.keys(ours), Object.keys(cdpCopy));
  assert.equal(ours.fmt.toString('hex'), cdpCopy.fmt.toString('hex'), 'fmt chunk of the .' + to);
  assert.equal(header(ours.LIST), header(cdpCopy.LIST), 'properties of the .' + to);
  if (await page.evaluate(() => CDP.page.module('textResult').analysis?.frames === 1)) {   // SPEC GRAB: nothing to hear
    await page.click('#analysisWav');
    await page.getByText(/one analysis window is too short/).waitFor({timeout: 60000});
    return '';
  }
  const sound = await save(page, '#analysisWav');
  assert.match(sound.name, /\.wav$/);
  const heard = chunks(await direct(cdp, 'pvoc', ['synth', '/i.' + to, '-f/o.wav'], {['/i.' + to]: new Uint8Array(swapped.bytes)}, '/o.wav'));
  assert.ok(heard.data.length > 0 && chunks(sound.bytes).data.length / chunks(sound.bytes).fmt.readUInt16LE(12) === heard.data.length / heard.fmt.readUInt16LE(12), 'resynthesis length');
  await page.click('#analysisListen');
  await page.waitForFunction(() => !document.getElementById('analysisAudio').hidden, null, {timeout: 30000});
  return '';
};
