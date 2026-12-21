// SUBMIX GETLEVEL: compare printed/file text to the direct native run.
// Use a repeatable, short mono WAV with bounded clipping intervals. No shared fixture files are changed.
const assert = require('node:assert/strict');
const mixfile = 'measurement.wav 0 1 2\n';
function fixture(pattern) {
  const rate = 44100, n = rate, b = Buffer.alloc(44 + 2 * n);
  b.write('RIFF', 0); b.writeUInt32LE(b.length - 8, 4); b.write('WAVEfmt ', 8);
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(2 * n, 40);
  for (let i = 0; i < n; i++) {
    const t = i / rate, v = pattern === 'constant' ? .75 : pattern === 'quiet' ? .05 :
      t >= .1 && t < .2 ? .75 : t >= .6 && t < .7 ? .65 : .05;
    b.writeInt16LE(Math.round(32767 * v), 44 + 2 * i);
  }
  return b;
}
const path = '/mixfile.mix', out = '/out.txt';
const sc = (name, mode, options = {}) => ({name, mode, ...options});
module.exports = {
  program: 'submix', generator: true, textOutput: out,
  list: [
    sc('mode 1: printed maximum and normalisation', 1, {argv: ['getlevel', '1', path], textStdout: true, peak: true}),
    sc('mode 2: two clipping locations', 2, {argv: ['getlevel', '2', path, out], times: [.1, .6]}),
    sc('mode 3: peak and both clipping locations', 3, {argv: ['getlevel', '3', path, out], times: [.1, .6], peak: true}),
    sc('end time isolates first clipping interval', 2, {parameters: {end: .4}, argv: ['getlevel', '2', path, out, '-e0.4'], times: [.1]}),
    sc('SUBMIX-013: nonzero start scans an earlier part of the sound', 3, {parameters: {start: .5, end: .9},
      argv: ['getlevel', '3', path, out, '-s0.5', '-e0.9'], times: [.1], peakAt: .1}),
    sc('quiet sound has no clipping locations', 2, {pattern: 'quiet', argv: ['getlevel', '2', path, out], times: [], expectText: ''}),
    sc('SUBMIX-014: final clipping run omitted in mode 2', 2, {pattern: 'constant', argv: ['getlevel', '2', path, out], times: [], expectText: ''}),
    sc('SUBMIX-014: mode 3 still gives the peak of a continuously clipping sound', 3,
      {pattern: 'constant', argv: ['getlevel', '3', path, out], times: [], peak: true}),
    sc('test end before start', 1, {parameters: {start: .8, end: .5}, problem: 'Test end (-e) must be after the test start (-s): CDP stops with “Mix starts after it ends”.'}),
    sc('start at mix end', 1, {parameters: {start: 1}, problem: 'Test end (-e) must be after the test start (-s): CDP stops with “Mix starts after it ends”.'})
  ],
  async prepareInputs({page, scenario}) {
    const b = fixture(scenario.pattern);
    await page.setInputFiles('#mqSounds', {name: 'measurement.wav', mimeType: 'audio/wav', buffer: b});
    await page.waitForFunction(() => CDP.page.module('maquette').sounds().length === 1);
    await page.evaluate(t => CDP.page.module('maquette').setText(t), mixfile);
    return {'/measurement.wav': new Uint8Array(b)};
  },
  async afterRender(page, s) {
    const data = await page.evaluate(() => ({
      text: CDP.page.module('textResult').text, times: CDP.page.module('maquette').clippingTimes(),
      summary: document.getElementById('mqClipSummary').textContent,
      hidden: document.getElementById('mqClipSummary').hidden
    }));
    if (s.peak) assert.match(data.text, /MAX SAMPLE ENCOUNTERED\s*:\s*1\.499\d+/);
    if (s.peakAt !== undefined) assert.match(data.text, /at 0\.100000 secs/);
    if (s.times) {
      const printed = [...data.text.matchAll(/^\s*Clip at time ([\d.]+) secs\s*:/gm)].map(m => Number(m[1]));
      assert.deepEqual(printed, s.times, 'expected native clipping times');
      assert.deepEqual(data.times, printed, 'maquette markers use CDP’s reported times');
      assert.equal(data.hidden, false);
      assert.match(data.summary, s.times.length ? /red ticks/ : /no clipping locations/);
    } else assert.equal(data.hidden, true, 'mode 1 has no clipping marker layer');
  }
};
