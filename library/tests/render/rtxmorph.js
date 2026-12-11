const assert = require('node:assert/strict');
const {analysisReference} = require('./formants-fixtures');

// Sound 1 = mono-b.wav (1.5 s), sound 2 = mono-a.wav (2 s), both analysed with pvoc anal 1 -c128.
module.exports = {
  program: 'morph', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  prepareInputs: analysisReference,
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
    {name: 'Shape buttons fit the morph to the overlap', mode: 1, parameters: {as: .25, ae: 1, fs: .25, fe: 1, stagger: .25}, shapes: true},
    {name: 'Refuse a start before sound 2 enters', parameters: {as: .1, ae: 1, fs: .3, fe: 1, stagger: .2}, problem: /before entry of 2nd soundfile/},
    {name: 'Refuse an end after sound 1 ends', parameters: {as: 0, ae: 1.6, fs: 0, fe: 1, stagger: 0}, problem: /beyond end of one of soundfiles/},
    {name: 'Refuse an end before the start', parameters: {as: .5, ae: .4, fs: 0, fe: 1, stagger: 0}, problem: /amp interpolation starttime/},
    {name: 'Require sound 2', missing: true, problem: /Load source 2/}
  ],
  async afterRender(page, scenario) {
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
    }
  }
};
