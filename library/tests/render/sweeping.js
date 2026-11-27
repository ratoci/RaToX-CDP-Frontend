// Render scenarios for FILTER SWEEPING (tests/render.js). Responses use lofrq = hifrq, so the filter stands still.
const {pitchWindows} = require('../pitch-windows');
const fixed = v => ({curve: false, value: v});
const f = [100, 300, 600, 900, 1000, 1100, 1500, 3000, 8000];
const notes = [[0, 220], [.65, 660], [1.34, 1200]];
const roll = {curve: true, points: notes};
module.exports = {
  program: 'filter', wav: 'mono-a.wav',
  list: [
    {name: 'mode 2 band-pass defaults', mode: 2, argv: ['sweeping', '2', '/in.wav', '-f/out.wav', '0.05', '1', '200', '3000', '0.5', '-t1']},
    {name: 'mode 3 low-pass, curves, phase 0', mode: 3, parameters: {phase: 0, gain: .5},
      automation: {lof: {curve: true, points: [[0, 100], [2, 400]]}, hif: {curve: true, points: [[0, 1000], [2, 6000]]}, swp: {curve: true, points: [[0, .1], [2, 2]]}, acuity: {curve: true, points: [[0, .05], [2, .3]]}}},
    {name: 'sweep frequency 0 (CDP uses 0.0001)', mode: 2, automation: {swp: fixed(0)}},
    {name: 'three filter frequencies with paired note rolls', mode: 2, noise: 2,
      parameters: {tail: .2, gain: .03}, timeline: {pitchRoll: true, rolls: {hif: true}},
      automation: {lof: roll, hif: roll, acuity: fixed(.002)}, pitchWindows: pitchWindows(notes, 2)},
    {name: 'SWEEPING-003 unstable sweep blocked', mode: 2, automation: {acuity: fixed(.0001), hif: fixed(15000)},
      problem: /^CDP fault SWEEPING-003: at .* the sweep reaches .* Hz, above the stable limit of 14\d\d\d Hz for acuity 0.0001/},
    {name: 'response mode 1 notch at 1000 Hz', noise: 8, mode: 1, parameters: {tail: 0}, automation: {acuity: fixed(.3), lof: fixed(1000), hif: fixed(1000)}, response: f},
    {name: 'response mode 2 band-pass at 1000 Hz', noise: 8, mode: 2, parameters: {tail: 0}, automation: {acuity: fixed(.3), lof: fixed(1000), hif: fixed(1000)}, response: f},
    {name: 'response mode 3 low-pass at 1000 Hz', noise: 8, mode: 3, parameters: {tail: 0}, automation: {acuity: fixed(.3), lof: fixed(1000), hif: fixed(1000)}, response: f},
    {name: 'response mode 4 high-pass at 1000 Hz', noise: 8, mode: 4, parameters: {tail: 0}, automation: {acuity: fixed(.3), lof: fixed(1000), hif: fixed(1000)}, response: f}
  ]
};
