// Render scenarios for PSOW GRAB (tests/render.js). The pitch trace is CDP's own for vox01.wav (psow-trace.js).
// GRAB always randomises the copy positions (PSOW-008), so renders with dur > 0 are compared by format and length only.
const points = require('./psow-trace');
const trace = {pitchTrace: {points, shape: 'linear'}};
module.exports = {
  program: 'psow', wav: 'vox01.wav', dataPanel: true,
  list: [
    {name: 'one chunk at 1 s', preset: trace, parameters: {time: 1, single: true, segcnt: 1}, argv: ['grab', '/in.wav', '/out.wav', '/pitch.txt', '1', '0', '1', '1', '1', '0', '1']},
    {name: 'one chunk of 3 grains at 0.4 s', preset: trace, parameters: {time: .4, single: true, segcnt: 3}},
    {name: '1 s of copies, density 2, spectrans 1.5', preset: trace, parameters: {time: .6, segcnt: 2, gain: .5}, duration: 1, automation: {density: {value: 2}, spectrans: {value: 1.5}}, random: true, randomLength: true},
    {name: 'density curve', preset: trace, parameters: {time: .8}, duration: 1.5, automation: {density: {curve: true, points: [[0, .5], [1.5, 3]]}}, random: true, randomLength: true},
    {name: 'time before the first grain', preset: trace, parameters: {time: 0}, problem: /before the first grain/, waitProblem: true}
  ]
};
