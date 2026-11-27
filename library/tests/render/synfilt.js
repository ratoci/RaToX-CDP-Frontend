const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const {execFileSync, spawnSync} = require('node:child_process');
const {midiHz, pitchWindows, checkPitchWindows} = require('../pitch-windows');
const notes = [[0, 55], [.4, 64], [.8, 72]];

function runScript(dir, script) {
  assert.match(script, /^#!\/bin\/sh\n/);
  const file = path.join(dir, 'render.sh');
  fs.writeFileSync(file, script);
  execFileSync('sh', ['-n', file]);
  const result = spawnSync('sh', [file], {timeout: 30000, encoding: 'utf8'});
  if (result.error) throw result.error;
  if (result.status === 127 && result.stderr.trim() === 'Install CDP SYNFILT and add it to PATH.') return null;
  assert.equal(result.status, 0, result.stderr || result.stdout || result.signal);
  const wav = fs.readFileSync(result.stdout.match(/^WAV: (.+)$/m)[1]);
  assert.equal(wav.toString('ascii', 8, 12), 'WAVE');
  assert(wav.length > 1000 && wav.subarray(200).some(v => v), 'native render contains signal');
  return wav;
}

function monoPcm16(wav, frames) {
  for (let pos = 12; pos + 8 <= wav.length;) {
    const id = wav.toString('ascii', pos, pos + 4);
    const size = wav.readUInt32LE(pos + 4), start = pos + 8;
    if (id === 'fmt ') {
      assert.equal(wav.readUInt16LE(start), 1, 'PCM format');
      assert.equal(wav.readUInt16LE(start + 2), 1, 'mono');
      assert.equal(wav.readUInt32LE(start + 4), 44100);
      assert.equal(wav.readUInt16LE(start + 14), 16);
    }
    if (id === 'data') {
      assert(size >= 2 * frames, 'audio covers the nominal duration');
      return wav.subarray(start, start + 2 * frames);
    }
    pos = start + size + (size & 1);
  }
  assert.fail('missing WAV sample data');
}

function residualDb(curve, fixed) {
  let energy = 0, product = 0, error = 0, fixedEnergy = 0;
  for (let i = 0; i < curve.length; i += 2) {
    const a = curve.readInt16LE(i), b = fixed.readInt16LE(i);
    energy += a * a;
    product += a * b;
    fixedEnergy += b * b;
  }
  assert(energy > 0 && fixedEnergy > 0, 'both renders have signal before the tail');
  const gain = product / fixedEnergy;
  for (let i = 0; i < curve.length; i += 2) {
    error += (curve.readInt16LE(i) - gain * fixed.readInt16LE(i)) ** 2;
  }
  return 10 * Math.log10(error / energy);
}

module.exports = {
  generator: true, native: true,
  afterRender: async (page, scenario) => {
    const script = await page.evaluate(() => CDP.page.module('textResult').text);
    await page.selectOption('#layout', 'separate');
    const notice = page.locator('.lanehead:has(#Qmode) > #synfiltQNotice');
    if (scenario.qNotice) {
      assert(await notice.isVisible(), 'Q fault is visible beside its lane');
      assert.match(await notice.textContent(), new RegExp(scenario.qNotice));
    } else {
      assert(await notice.isHidden(), 'fixed Q needs no fault readout');
    }
    if (scenario.mode === 2) {
      const bank = page.locator('#dataText-bank'), original = await bank.inputValue();
      await bank.fill('0 60 1 67 .5\n.2 62 1 69 .5\n; end of bank\n');
      assert.match(await notice.textContent(), /A single render Q cannot be predicted/);
      await bank.fill(original);
      assert.match(await notice.textContent(), new RegExp(scenario.qNotice));
    }

    fs.mkdirSync('test-results', {recursive: true});
    const dir = fs.mkdtempSync(path.resolve('test-results/synfilt-'));
    try {
      const wav = runScript(dir, script);
      if (!wav) return 'desktop SYNFILT is unavailable';
      if (scenario.pitchWindows) {
        const pcm = monoPcm16(wav, Math.round(scenario.duration * 44100));
        const samples = Float32Array.from({length: pcm.length / 2}, (_, i) => pcm.readInt16LE(2 * i) / 32768);
        checkPitchWindows(samples, 44100, scenario.pitchWindows);
      }
      if (scenario.compareFixedQ) {
        // Compare the signal before the tail and account for CDP's level-matching gain.
        const frames = Math.round(scenario.duration * 44100);
        const curve = monoPcm16(wav, frames);
        const qArg = "'44100' '1' 'Q.txt'";
        assert(script.includes(qArg), 'render script passes the plain Q table to SYNFILT');
        const residuals = [5, 200, 20].map(q => {
          const fixedScript = script.replace(qArg, "'44100' '1' '" + q + "'");
          const fixed = monoPcm16(runScript(dir, fixedScript), frames);
          assert(!curve.equals(fixed), 'Q curve and fixed Q ' + q + ' differ in the rendered audio');
          return residualDb(curve, fixed);
        });
        assert(residuals[2] < Math.min(residuals[0], residuals[1]) - 15,
          'curve tracks fixed Q 20 most closely (gain-matched residuals for Q 5, 200, 20 in dB: ' + residuals.join(', ') + ')');
      }
    } finally {
      fs.rmSync(dir, {recursive: true});
    }
  },
  list: [
    {name: 'single pitch with native breakpoint table', duration: .3,
      automation: {pitch: {curve: true, points: [[0, 60], [.15, 65]]}},
      argv: ['synfilt', '1', '/out.wav', '/pitch.txt', '44100', '1', '15', '1', '-6', '1'],
      tables: {'/pitch.txt': '0 60\n0.15 65\n0.3 65\n'}},
    {name: 'variable filter bank native render', mode: 2, parameters: {chans: 2}, automation: {Q: {curve: true, points: [[0, 12], [.5, 18]]}},
      argv: ['synfilt', '2', '/out.wav', '/bank.txt', '44100', '2', '/Q.txt', '1', '-6', '1'],
      tables: {'/Q.txt': '0 12\n0.5 18\n'}, qNotice: 'SYNFILT-003 · Expected render Q 18'},
    {name: 'native filtered noise follows three held pitches', duration: 1.2,
      timeline: {pitchRoll: true}, automation: {pitch: {curve: true, points: notes}, Q: {value: 200}},
      pitchWindows: pitchWindows(notes, 1.2, midiHz)},
    {name: 'SYNFILT-003 compares the plain Q curve with fixed Q 5, 200 and 20', duration: .5,
      automation: {Q: {curve: true, points: [[0, 5], [.25, 200], [.5, 20]]}},
      argv: ['synfilt', '1', '/out.wav', '/pitch.txt', '44100', '1', '/Q.txt', '1', '-6', '1'],
      tables: {'/pitch.txt': '0 60\n0.5 60\n', '/Q.txt': '0 5\n0.25 200\n0.5 20\n'},
      qNotice: 'SYNFILT-003 · Expected render Q 20', compareFixedQ: true}
  ]
};
