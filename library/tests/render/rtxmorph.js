const assert = require('node:assert/strict');
const {analysisReference} = require('./formants-fixtures');

// RTXMORPH-003: the direct run gets sound 2 with sound 1's original sample type in its header, as the page stages it.
function fmtAt(b) { for (let at = 12; at + 8 <= b.length;) { const n = b.readUInt32LE(at + 4); if (b.toString('latin1', at, at + 4) === 'fmt ') return at + 8; at += 8 + n + (n % 2); } return -1; }
function matchType(a, b) {
  a = Buffer.from(a); b = Buffer.from(b);
  const fa = fmtAt(a), fb = fmtAt(b);
  if (a.toString('latin1', fa + 24, fa + 28) === Buffer.from([0xc2, 0xb9, 0x12, 0x83]).toString('latin1')) {
    for (const [from, to] of [[8, 16], [18, 20], [52, 54]]) a.copy(b, fb + from, fa + from, fa + to);
  } else {
    const at = buf => buf.indexOf('original sampsize\n', 0, 'latin1') + 18;
    a.copy(b, at(b), at(a), at(a) + 8);
  }
  return new Uint8Array(b);
}
async function mixedReference(args) {
  const inputs = await analysisReference(args), name = Object.keys(inputs)[0];
  return {[name]: matchType(args.inputBytes, inputs[name])};
}

// Sound 1 = mono-b.wav (1.5 s), sound 2 = mono-a.wav (2 s), both analysed with pvoc anal 1 -c128.
module.exports = {
  program: 'morph', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  prepareInputs: args => args.scenario.mixed ? mixedReference(args) : analysisReference(args),
  list: [
    {name: 'Linear morph with stagger and bent curves', mode: 1,
      parameters: {as: .3, ae: 1.2, fs: .5, fe: 1.4, expa: 2, expf: .5, stagger: .3},
      argv: ['morph', '1', '/in.ana', '/in2.ana', '/out.ana', '0.3', '1.2', '0.5', '1.4', '2', '0.5', '-s0.3'], predicted: true},
    {name: 'Cosinusoidal morph without stagger', mode: 2,
      parameters: {as: .1, ae: 1, fs: .2, fe: 1.3, expa: 1, expf: 3, stagger: 0},
      argv: ['morph', '2', '/in.ana', '/in2.ana', '/out.ana', '0.1', '1', '0.2', '1.3', '1', '3'], predicted: true},
    {name: 'Morph PVOC-EX analysis files', analysisSource: {format: 'pvx', flags: ['-c128']}, mode: 1,
      parameters: {as: 0, ae: 1, fs: 0, fe: 1, expa: 1, expf: 1, stagger: 0},
      argv: ['morph', '1', '/in.pvx', '/in2.pvx', '/out.pvx', '0', '1', '0', '1', '1', '1']},
    {name: 'Accept a 24-bit sound 2 with a 16-bit sound 1 (RTXMORPH-003)', reference: 'vox01.wav', mixed: true, mode: 1,
      parameters: {as: 0, ae: 1, fs: 0, fe: 1, expa: 1, expf: 1, stagger: 0}, typeNote: /from a 24-bit/},
    {name: 'Accept mixed sample types in PVOC-EX (RTXMORPH-003)', reference: 'vox01.wav', mixed: true, analysisSource: {format: 'pvx', flags: ['-c128']}, mode: 2,
      parameters: {as: .1, ae: 1, fs: .1, fe: 1.2, expa: 1, expf: 1, stagger: .1}, typeNote: /24-bit integer/, predicted: true},
    {name: 'Shape buttons fit the morph to the overlap', mode: 1, parameters: {as: .25, ae: 1, fs: .25, fe: 1, stagger: .25}, shapes: true},
    {name: 'Refuse a start before sound 2 enters', parameters: {as: .1, ae: 1, fs: .3, fe: 1, stagger: .2}, problem: /before entry of 2nd soundfile/},
    {name: 'Refuse an end after sound 1 ends', parameters: {as: 0, ae: 1.6, fs: 0, fe: 1, stagger: 0}, problem: /beyond end of one of soundfiles/},
    {name: 'Refuse an end before the start', parameters: {as: .5, ae: .4, fs: 0, fe: 1, stagger: 0}, problem: /amp interpolation starttime/},
    {name: 'Require sound 2', missing: true, problem: /Load source 2/}
  ],
  async afterRender(page, scenario) {
    if (scenario.typeNote) {
      const note = await page.locator('#morphTypeNote').textContent();
      assert.match(note, scenario.typeNote);
    }
    if (scenario.predicted) {
      // The map's prediction must equal CDP's frames up to float32 rounding (RTXMORPH-001: the last few frames may be added or dropped).
      const c = await page.evaluate(() => CDP.page.module('morphMap').comparison);
      assert.ok(c && c.worst < 1e-5, 'prediction differs from the render: ' + JSON.stringify(c));
      assert.ok(Math.abs(c.rendered - c.predicted) < 64, 'output length far from the prediction: ' + JSON.stringify(c));
    }
    if (scenario.shapes) {
      const state = () => page.evaluate(() => { const s = CDP.page.state; return [s.as, s.ae, s.fs, s.fe]; });
      await page.getByRole('button', {name: 'Together', exact: true}).click();
      const [as, ae, fs, fe] = await state();
      assert.equal(as, .25); assert.equal(fs, .25); assert.equal(ae, fe); const d1 = await page.evaluate(() => CDP.page.module('labelledSources').list()[0].d);
      assert.ok(ae > 1.4 && ae <= d1, 'ends by the end of sound 1 (' + d1 + ' s): ' + ae);
      await page.getByRole('button', {name: 'Amplitude first'}).click();
      const [as2, ae2, fs2, fe2] = await state();
      assert.ok(as2 < fs2 && ae2 < fe2, 'amplitude leads');
      assert.equal(await page.evaluate(() => CDP.page.problem()), '');
      // Drag sound 2 to the right: the stagger grows and the morph times follow it.
      const before = await page.evaluate(() => ({...CDP.page.state}));
      const box = await page.locator('#morphMap').boundingBox(), y = box.y + 4 + 64 + 6 + 32;
      await page.mouse.move(box.x + box.width / 2, y); await page.mouse.down();
      await page.mouse.move(box.x + box.width / 2 + 40, y, {steps: 4}); await page.mouse.up();
      const after = await page.evaluate(() => ({...CDP.page.state}));
      const moved = after.stagger - before.stagger;
      assert.ok(moved > .02, 'stagger moved by ' + moved);
      assert.ok(Math.abs(after.as - before.as - moved) < 1e-3, 'as follows the stagger');
      // Drag the amplitude end handle far past the end of sound 1: it stops at CDP's limit and the settings stay valid.
      const st = await page.evaluate(() => ({...CDP.page.state, span: CDP.page.module('labelledSources').list()[0].d}));
      const xOf = t => box.x + 112 + t / Math.max(st.span, st.stagger + 2) * (box.width - 122);
      const ay = box.y + 4 + 2 * 70 + 52 - 4 - (52 - 8);   // amplitude lane, ratio 1
      await page.mouse.move(xOf(st.ae), ay); await page.mouse.down();
      await page.mouse.move(box.x + box.width - 2, ay, {steps: 4}); await page.mouse.move(box.x + box.width + 200, ay); await page.mouse.up();
      const end = await page.evaluate(() => ({ae: CDP.page.state.ae, problem: CDP.page.problem()}));
      assert.equal(end.problem, '', 'dragged too far: ' + end.problem);
      assert.ok(end.ae > st.ae && end.ae <= st.span, 'ae stops at the end of sound 1: ' + JSON.stringify([st.ae, end.ae, st.span]));
    }
  }
};
