// Render scenarios for PSOW CUTATGRAIN (tests/render.js). The pitch trace is CDP's own for vox01.wav (psow-trace.js).
const points = require('./psow-trace');
const trace = {pitchTrace: {points, shape: 'linear'}};
module.exports = {
  program: 'psow', wav: 'vox01.wav', dataPanel: true,
  list: [
    {name: 'mode 1 at 0.6 s', mode: 1, preset: trace, parameters: {time: .6}, argv: ['cutatgrain', '1', '/in.wav', '/out.wav', '/pitch.txt', '0.6']},
    {name: 'mode 2 at 0.6 s', mode: 2, preset: trace, parameters: {time: .6}},
    {name: 'after the last grain', mode: 2, preset: trace, parameters: {time: 1.297}, problem: /after the last grain start/, waitProblem: true}
  ]
};
