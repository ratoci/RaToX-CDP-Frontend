// Render scenarios for PSOW LOCATE (tests/render.js). CDP prints the result.
const points = require('./psow-trace');
const trace = {pitchTrace: {points, shape: 'linear'}};
module.exports = {
  program: 'psow', wav: 'vox01.wav', textStdout: true,
  list: [
    {name: 'grain at 0.6 s', preset: trace, parameters: {time: .6}, argv: ['locate', '/in.wav', '/pitch.txt', '0.6']},
    {name: 'grain at the start', preset: trace, parameters: {time: 0}},
    {name: 'after the last grain', preset: trace, parameters: {time: 1.297}, problem: /after the last grain start/, waitProblem: true}
  ]
};
