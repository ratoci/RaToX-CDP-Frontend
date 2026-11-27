// Render scenarios for FILTER VARIABLE (tests/render.js).
const fixed = v => ({curve: false, value: v});
const f = [100, 300, 600, 900, 1000, 1100, 1500, 3000, 8000];
module.exports = {
  program: 'filter', wav: 'mono-a.wav',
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
    {name: 'response mode 4 high-pass', noise: 12, mode: 4, parameters: {tail: 0}, automation: {acuity: fixed(.3), frq: fixed(1000)}, response: f}
  ]
};
