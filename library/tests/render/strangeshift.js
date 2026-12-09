const assert = require('node:assert/strict');

async function dragAtCursor(page, fromHz, toHz) {
  const plot = page.locator('#shiftSpectrum');
  await plot.scrollIntoViewIfNeeded();
  const box = await plot.boundingBox();
  assert.ok(box);
  const x = box.x + 51 + (box.width - 51 - 12) / 2;
  const y = hz => box.y + 10 + (1 - Math.log1p(hz / 20) / Math.log1p(22050 / 20)) * (box.height - 10 - 25);
  await page.mouse.move(x, y(fromHz));
  await page.mouse.down();
  await page.mouse.move(x, y(toHz), {steps: 3});
  await page.mouse.up();
}

async function midpoint(page) {
  await page.locator('#shiftSpectrumCursor').evaluate(el => {
    el.valueAsNumber = Number(el.max) / 2;
    el.dispatchEvent(new Event('input'));
  });
}

module.exports = {
  program: 'strange', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  list: [
    {name: 'Mode 1, shift the whole spectrum', mode: 1,
      automation: {frqshift: {value: 200}}, argv: ['shift', '1', '/in.ana', '/out.ana', '200']},
    {name: 'Mode 2, shift above a moving boundary', mode: 2, dragCurve: true,
      automation: {frqshift: {value: -90}, frq_divide: {curve: true, points: [[0, 300], [1, 2000]]}},
      argv: ['shift', '2', '/in.ana', '/out.ana', '-90', '/frq_divide.txt']},
    {name: 'Mode 3, shift below a fixed boundary', mode: 3, dragFixed: true,
      automation: {frqshift: {value: 150}, frq_divide: {value: 1200}},
      argv: ['shift', '3', '/in.ana', '/out.ana', '150', '1200']},
    {name: 'Mode 4, keep the same bounds CDP receives when reversed', mode: 4,
      automation: {frqshift: {value: 100}, frqlo: {value: 3500}, frqhi: {value: 1500}},
      argv: ['shift', '4', '/in.ana', '/out.ana', '100', '3500', '1500']},
    {name: 'Mode 5, use logarithmic interpolation and cross zero', mode: 5, analysisSource: {format: 'pvx', flags: ['-c128']},
      parameters: {logInterp: true}, automation: {
        frqshift: {curve: true, points: [[0, -180], [.4, -40], [.9, 110]]},
        frqlo: {curve: true, points: [[0, 350], [1, 500]]}, frqhi: {curve: true, points: [[0, 3000], [1, 5000]]}
      }, argv: ['shift', '5', '/in.pvx', '/out.pvx', '/frqshift.txt', '/frqlo.txt', '/frqhi.txt', '-l']}
  ],
  async afterRender(page, scenario) {
    if (!scenario.dragCurve && !scenario.dragFixed) return;
    await midpoint(page);
    const time = await page.locator('#shiftSpectrumCursor').evaluate(el => el.valueAsNumber);
    const from = scenario.dragCurve ? 300 + 1700 * time : 1200;
    await dragAtCursor(page, from, 1800);
    const state = await page.evaluate(() => ({
      boundary: CDP.page.preset().automation.parameters.frq_divide,
      command: CDP.page.command(),
      field: document.getElementById('frq_divideval').valueAsNumber
    }));
    assert.ok(Math.abs(state.field - 1800) < 70, 'The numeric boundary follows the drag (received ' + state.field + ' Hz)');
    if (scenario.dragCurve) {
      assert.equal(state.boundary.curve, true);
      assert.equal(state.boundary.points.length, 3);
      assert.deepEqual(state.boundary.points[0], [0, 300]);
      assert.deepEqual(state.boundary.points[2], [1, 2000]);
      const [t, hz] = state.boundary.points[1];
      assert.ok(Math.abs(t - time) < 1e-8, 'The drag keeps a single point at the shared cursor');
      const exported = state.command.tables['/frq_divide.txt'].trim().split('\n').map(row => row.split(' ').map(Number));
      assert.ok(exported.some(([at, value]) => Math.abs(at - t) < 1e-7 && Math.abs(value - hz) < 1e-7));
    } else {
      assert.equal(state.boundary.curve, false);
      assert.equal(Number(state.command.argv.at(-1)), state.boundary.value);
    }
    await page.locator('#frq_divideval').fill('1400');
    await page.locator('#frq_divideval').press('Tab');
    await page.waitForFunction(() => document.getElementById('shiftSpectrumReadout').textContent.includes('frq_divide 1400 Hz'));
  }
};
