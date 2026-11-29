// Render scenarios for SYNFILT (tests/render.js). The engine (synfilt.wasm, defs/synfilt-kernel.js) comes from
// cdp-wasm 0.8.0 and is not in the 0.7.0 package, so the direct run uses a copy of the package with it added.
const assert = require('node:assert/strict');
const {pitchWindows, midiHz} = require('../pitch-windows');
const notes = [[0, 55], [.4, 64], [.8, 72]];

// Interleaved samples of a WAV file (16-bit PCM or 32-bit float), as numbers from -1 to 1.
function samples(bytes) {
  const b = Buffer.from(bytes);
  let fmt, data;
  for (let p = 12; p + 8 <= b.length;) {
    const id = b.toString('latin1', p, p + 4), size = b.readUInt32LE(p + 4);
    if (id === 'fmt ') fmt = b.subarray(p + 8, p + 8 + size);
    if (id === 'data') data = b.subarray(p + 8, p + 8 + size);
    p += 8 + size + (size & 1);
  }
  const float = fmt.readUInt16LE(0) === 3 || fmt.readUInt16LE(14) === 32, ch = fmt.readUInt16LE(2), sr = fmt.readUInt32LE(4);
  const x = float ? Float32Array.from({length: data.length / 4}, (_, i) => data.readFloatLE(4 * i))
    : Float32Array.from({length: data.length / 2}, (_, i) => data.readInt16LE(2 * i) / 32768);
  return {x, ch, sr, seconds: x.length / ch / sr};
}
function rmsDb({x, ch, sr}, from, to) {
  const a = Math.round(from * sr) * ch, b = Math.min(x.length, Math.round(to * sr) * ch);
  let e = 0;
  for (let i = a; i < b; i++) e += x[i] * x[i];
  return 10 * Math.log10(e / (b - a) + 1e-24);
}
async function renderPage(page, change) {
  await page.evaluate(change => {
    const p = CDP.page.preset();
    for (const [id, a] of Object.entries(change)) Object.assign(p.automation.parameters[id], a);
    CDP.page.restore(p);
  }, change);
  await page.click('#render');
  await page.waitForFunction(() => /^(Rendered|Render failed)/.test(document.getElementById('status').textContent), null, {timeout: 120000});
  return Buffer.from(await page.evaluate(() => Array.from(CDP.page.result.bytes)));
}
// Gain-matched residual (dB) of the first `frames` mono samples of a against b.
function residualDb(a, b, frames) {
  let energy = 0, product = 0, bEnergy = 0, error = 0;
  for (let i = 0; i < frames; i++) { energy += a[i] * a[i]; product += a[i] * b[i]; bEnergy += b[i] * b[i]; }
  const gain = product / bEnergy;
  for (let i = 0; i < frames; i++) error += (a[i] - gain * b[i]) ** 2;
  return 10 * Math.log10(error / energy);
}

module.exports = {
  program: 'synfilt', generator: true, extraEngines: ['synfilt'],
  afterRender: async (page, scenario) => {
    const out = samples(await page.evaluate(() => Array.from(CDP.page.result.bytes)));
    assert(await page.evaluate(() => document.getElementById('engineNotes').textContent.includes('Oliver Larkin')), 'the notes name the kernel');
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
    if (scenario.sustains) {
      // SYNFILT-005/-006 fixed: the whole data duration sounds at full level, with a fade-in and a trimmed tail.
      const d = scenario.duration, body = rmsDb(out, .02, d - .02);
      assert(out.seconds >= d && out.seconds < d + scenario.sustains.maxTail, 'output ' + out.seconds.toFixed(3) + ' s');
      for (const [a, b] of [[.02, d / 4], [d / 4, d / 2], [d / 2, 3 * d / 4], [3 * d / 4, d - .02]]) {
        assert(Math.abs(rmsDb(out, a, b) - body) < 3, 'level ' + a.toFixed(2) + '–' + b.toFixed(2) + ' s within 3 dB of the body');
      }
      assert(rmsDb(out, 0, .002) < body - 10, 'fade-in at the start');
    }
    if (scenario.compareFixedQ) {
      // SYNFILT-003: the plain Q curve is passed and the render is closest to the final Q (20) of the curve.
      const frames = Math.round(scenario.duration * 44100), curve = out.x;
      const residuals = [];
      for (const q of [5, 200, 20]) {
        const fixed = samples(await renderPage(page, {Q: {curve: false, value: q}})).x;
        residuals.push(residualDb(curve, fixed, frames));
      }
      assert(residuals[2] < Math.min(residuals[0], residuals[1]) - 15,
        'curve tracks fixed Q 20 most closely (gain-matched residuals for Q 5, 200, 20 in dB: ' + residuals.map(r => r.toFixed(1)).join(', ') + ')');
    }
  },
  list: [
    {name: 'single pitch with breakpoint table', duration: .3,
      automation: {pitch: {curve: true, points: [[0, 60], [.15, 65]]}},
      argv: ['synfilt', '1', '/out.wav', '/pitch.txt', '44100', '1', '15', '1', '-6', '1'],
      tables: {'/pitch.txt': '0 60\n0.15 65\n0.3 65\n'}},
    {name: 'variable filter bank, stereo, Q curve', mode: 2, parameters: {chans: 2}, automation: {Q: {curve: true, points: [[0, 12], [.5, 18]]}},
      argv: ['synfilt', '2', '/out.wav', '/bank.txt', '44100', '2', '/Q.txt', '1', '-6', '1'],
      tables: {'/Q.txt': '0 12\n0.5 18\n'}, qNotice: 'SYNFILT-003 · Expected render Q 18'},
    {name: 'filtered noise follows three held pitches', duration: 1.2,
      timeline: {pitchRoll: true}, automation: {pitch: {curve: true, points: notes}, Q: {value: 200}},
      pitchWindows: pitchWindows(notes, 1.2, midiHz)},
    {name: 'SYNFILT-006 fixed: 1 s at Q 2 sustains for the whole second', duration: 1,
      automation: {Q: {value: 2}}, sustains: {maxTail: .1}},
    {name: 'SYNFILT-005/-006 fixed: 3 s, 8 harmonics, Q 30', duration: 3,
      parameters: {hcnt: 8}, automation: {Q: {value: 30}}, sustains: {maxTail: 1}},
    {name: 'longer than one buffer: 7 s, tail trimmed', duration: 7, automation: {Q: {value: 20}}, sustains: {maxTail: 1}},
    {name: 'SYNFILT-003 compares the plain Q curve with fixed Q 5, 200 and 20', duration: .5,
      automation: {Q: {curve: true, points: [[0, 5], [.25, 200], [.5, 20]]}},
      argv: ['synfilt', '1', '/out.wav', '/pitch.txt', '44100', '1', '/Q.txt', '1', '-6', '1'],
      tables: {'/pitch.txt': '0 60\n0.5 60\n', '/Q.txt': '0 5\n0.25 200\n0.5 20\n'},
      qNotice: 'SYNFILT-003 · Expected render Q 20', compareFixedQ: true}
  ]
};
