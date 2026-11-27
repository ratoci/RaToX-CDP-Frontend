// SYNTH WAVE render scenarios (tests/render.js).
const assert = require('node:assert/strict');
const {pitchWindows} = require('../pitch-windows');
const notes = [[0, 220], [.181, 330], [.401, 440]];

async function checkWaveEditing(page, scenario) {
  if (scenario.timeline?.pitchRoll) {
    const table = await page.evaluate(() => CDP.page.command().tables['/freq.txt']);
    const rows = table.trim().split('\n').map(line => line.split(' ').map(Number));
    const {sr} = scenario.parameters, lookup = Math.round(.01 * sr) / sr;
    const points = scenario.automation.freq.points;
    for (let t = 0; t < scenario.duration; t += lookup) {
      const index = rows.findIndex(([time]) => time >= t);
      const [end, high] = rows[Math.max(0, index)], [start, low] = rows[Math.max(0, index - 1)];
      const value = end === start ? high : low + (high - low) * (t - start) / (end - start);
      assert(Math.abs(value - points.findLast(([time]) => time <= t)[1]) < 1e-8, 'held pitch at native lookup ' + t);
    }
  }
  if (!scenario.editAfterRender) return;
  await page.evaluate(() => {
    const preset = CDP.page.preset();
    preset.automation.duration = 1;
    preset.automation.pitchSnap = false;
    const pitch = preset.automation.parameters.freq;
    pitch.points = [[0, 440], [.4, 440], [.406, 442], [.8, 500]];
    delete pitch.handles;
    CDP.page.restore(preset);
  });
  await page.click('#render');
  await page.waitForFunction(() => document.querySelector('#status').textContent.startsWith('Rendered'));
  const lane = page.locator('#freq');
  await lane.scrollIntoViewIfNeeded();
  const box = await lane.boundingBox();
  const position = (t, hz) => [box.x + t * box.width, box.y + 10 + (1 - Math.log(hz / 110) / Math.log(8)) * (box.height - 20)];
  await page.mouse.move(...position(.406, 442));
  await page.mouse.down();
  await page.mouse.move(...position(.5, 600), {steps: 6});
  await page.mouse.up();
  const points = await page.evaluate(() => CDP.page.preset().automation.parameters.freq.points);
  assert.equal(points[1][0], .4);
  assert(Math.abs(points[2][0] - .5) < .002 && Math.abs(points[2][1] - 600) < 4, 'the nearest pitch point moves after rendering');
  assert.match(await page.locator('#status').textContent(), /^Settings changed/);
}

module.exports = {
  program: 'synth', generator: true, afterRender: checkWaveEditing,
  list: [
    {name: 'sine, PCM16 without a source', duration: .2,
      argv: ['wave', '1', '/out.wav', '44100', '1', '0.2', '440', '-a1', '-t256']},
    {name: 'square, stereo float with both breakpoint lanes', mode: 2, duration: .2,
      parameters: {sr: 48000, chans: 2, float: true},
      automation: {freq: {curve: true, points: [[0, 440], [.1, 660]]}, amp: {curve: true, points: [[0, .1], [.2, .5]]}},
      argv: ['wave', '2', '-f/out.wav', '48000', '2', '0.2', '/freq.txt', '-a/amp.txt', '-t256'],
      tables: {'/freq.txt': '0 440\n0.1 660\n0.2 660\n', '/amp.txt': '0 0.1\n0.2 0.5\n'}},
    {name: 'triangle, three held pitches at 22,050 Hz', mode: 3, duration: .6,
      parameters: {sr: 22050}, automation: {freq: {curve: true, points: notes}},
      timeline: {pitchRoll: true}, pitchWindows: pitchWindows(notes, .6)},
    {name: 'ramp, adaptive glissando with two time and pitch handles', mode: 4, duration: .2, editAfterRender: true,
      parameters: {float: true},
      automation: {freq: {curve: true, glissando: true, points: [[0, 220], [.2, 660]],
        handles: [[[.15, 20], [.85, -25]], null]}},
      argv: ['wave', '4', '-f/out.wav', '44100', '1', '0.2', '/freq.txt', '-a1', '-t256']},
    {name: 'native sample-count overflow blocked', duration: 7200, parameters: {sr: 96000, chans: 16},
      problem: 'CDP fault WAVE-001: this duration, sample rate and channel count exceed the native sample-count limit.'}
  ]
};
