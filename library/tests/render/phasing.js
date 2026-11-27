// Render scenarios for FILTER PHASING (tests/render.js). Mode 2 notches are deep: points are chosen away from them.
const fixed = v => ({curve: false, value: v});
module.exports = {
  program: 'filter', wav: 'mono-a.wav',
  list: [
    {name: 'mode 2 defaults', mode: 2, argv: ['phasing', '2', '/in.wav', '-f/out.wav', '0.5', '5', '-t1']},
    {name: 'mode 1, delay curve, linear, prescale −0.5', mode: 1, parameters: {prescale: -.5, lin: true},
      automation: {delay: {curve: true, points: [[0, 1], [2, 12]]}}},
    {name: 'delay above half the source rejected', mode: 2, automation: {delay: fixed(1001)}, problem: /^Delay \(delay, one sample to half the source duration, .*\) must be between 0\.0226757 and 1000 ms\.$/},
    {name: 'response mode 1 is flat', noise: 8, mode: 1, parameters: {gain: .5, tail: 0}, automation: {delay: fixed(2)}, response: [100, 300, 1000, 3000, 10000]},
    {name: 'response mode 2 gain 0.5, 2 ms', noise: 8, mode: 2, parameters: {gain: .5, tail: 0}, automation: {delay: fixed(2)}, response: [50, 100, 200, 400, 1000, 1500, 3000, 5000, 8000, 12000]},
    {name: 'response mode 2 gain −0.7, 0.5 ms, prescale 0.8', noise: 8, mode: 2, parameters: {gain: -.7, prescale: .8, tail: 0}, automation: {delay: fixed(.5)}, response: [100, 400, 700, 1500, 2000, 5000, 8000, 12000]}
  ]
};
