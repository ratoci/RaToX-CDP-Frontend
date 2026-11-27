// Render scenarios for FILTER VARIABLE (tests/render.js).
const assert = require('node:assert/strict');
const {pitchWindows} = require('../pitch-windows');
const fixed = v => ({curve: false, value: v});
const notes = [[0, 220], [.48, 660], [1.11, 1200], [1.63, 440]];
// Note roll: at the start of every 128-sample block (where CDP sets the coefficient) the frq table must give the held note.
async function checkRoll(page, sc) {
  if (!sc.timeline?.pitchRoll) return;
  const table = await page.evaluate(() => CDP.page.command().tables['/frq.txt']);
  const rows = table.trim().split('\n').map(line => line.split(' ').map(Number)), rate = 44100, points = sc.automation.frq.points;
  for (let k = 0; k * 128 / rate < 2; k++) {
    const t = k * 128 / rate, i = rows.findIndex(([time]) => time >= t - 1e-12);
    const [end, high] = rows[Math.max(0, i)], [start, low] = rows[Math.max(0, i - 1)];
    const value = end === start ? high : low * (high / low) ** ((t - start) / (end - start));
    const held = points.findLast(([time]) => time <= t)[1], next = points.find(([time]) => time > t - 128 / rate && time <= t);
    assert(Math.abs(value - held) < 1e-6 || next, 'held frq at block ' + k + ': ' + value + ' vs ' + held);
  }
}
const f = [100, 300, 600, 900, 1000, 1100, 1500, 3000, 8000];
module.exports = {
  program: 'filter', wav: 'mono-a.wav', afterRender: checkRoll,
  list: [
    {name: 'mode 1 notch, defaults', mode: 1, argv: ['variable', '1', '/in.wav', '-f/out.wav', '0.05', '1', '440', '-t1']},
    {name: 'mode 2 band-pass, frq curve', mode: 2, parameters: {gain: .5, tail: .2},
      automation: {frq: {curve: true, points: [[0, 200], [1, 2000], [2, 500]]}}},
    {name: 'mode 3 low-pass, acuity curve', mode: 3, automation: {acuity: {curve: true, points: [[0, .02], [2, .8]]}, frq: fixed(1200)}},
    {name: 'mode 4 high-pass, stereo', wav: 'stereo.wav', mode: 4, automation: {acuity: fixed(.5), frq: fixed(2000)}},
    {name: 'frq above nyquist rejected', mode: 2, automation: {frq: fixed(30000)}, problem: 'Filter frequency (frq, 0.1 Hz to nyquist) must be between 0.1 and 22050 Hz.'},
    {name: 'VARIABLE-002 unstable setting blocked', mode: 2, automation: {acuity: fixed(1), frq: fixed(9000)},
      problem: 'CDP fault VARIABLE-002: at 0 s the filter frequency 9000 Hz is above the stable limit of 8675 Hz for acuity 1 at this sample rate. CDP would write invalid samples. Lower the frequency or the acuity.'},
    {name: 'response mode 1 notch', noise: 12, mode: 1, parameters: {tail: 0}, automation: {acuity: fixed(.3), frq: fixed(1000)}, response: f},
    {name: 'response mode 1 notch, acuity 0.05 near 440 Hz', noise: 12, mode: 1, parameters: {tail: 0}, response: [300, 400, 430, 436, 440, 444, 450, 480, 600]},
    {name: 'response mode 2 band-pass', noise: 12, mode: 2, parameters: {tail: 0}, automation: {acuity: fixed(.3), frq: fixed(1000)}, response: f},
    {name: 'response mode 3 low-pass', noise: 12, mode: 3, parameters: {tail: 0}, automation: {acuity: fixed(.3), frq: fixed(1000)}, response: f},
    {name: 'response mode 4 high-pass', noise: 12, mode: 4, parameters: {tail: 0}, automation: {acuity: fixed(.3), frq: fixed(1000)}, response: f},
    {name: 'mode 2 band-pass, four filter frequencies on the note roll (VARIABLE-007)', mode: 2, noise: 2,
      parameters: {tail: .2, gain: .03}, timeline: {pitchRoll: true},
      automation: {frq: {curve: true, points: notes}, acuity: fixed(.002)}, pitchWindows: pitchWindows(notes, 2)},
    {name: 'mode 2 band-pass, glissando curve on frq', mode: 2, parameters: {tail: .2},
      automation: {frq: {curve: true, glissando: true, points: [[0, 220], [2, 880]], handles: [[[.15, 20], [.85, -25]], null]}}}
  ]
};
