// Render scenarios for PSOW SUSTAIN (tests/render.js). The pitch trace is CDP's own for vox01.wav (psow-trace.js).
const points = require('./psow-trace');
const trace = {pitchTrace: {points, shape: 'linear'}};
module.exports = {
  program: 'psow', wav: 'vox01.wav', dataPanel: true,
  list: [
    {name: 'hold at 0.6 s for 3 s, segcnt 2', preset: trace, parameters: {time: .6, segcnt: 2}, duration: 3, argv: ['sustain', '/in.wav', '/out.wav', '/pitch.txt', '0.6', '3', '2', '6.5', '0', '0', '1']},
    {name: 'vibrato, transposition, smooth', preset: trace, parameters: {time: .6, segcnt: 2, smooth: true}, duration: 3, automation: {vibfrq: {value: 5}, vibdepth: {value: 1}, transpos: {value: -3}}},
    {name: 'transposition curve and gain contour', preset: trace, parameters: {time: .9, segcnt: 1}, duration: 4, automation: {transpos: {curve: true, points: [[0, 0], [4, 7]]}, gain: {curve: true, points: [[0, 1], [4, .3]]}}},
    {name: 'dur not longer than the source', preset: trace, parameters: {time: .6}, duration: 1, problem: /dur must be longer than the source/}
  ]
};
