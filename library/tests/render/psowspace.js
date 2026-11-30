// Render scenarios for PSOW SPACE (tests/render.js). Stereo output.
const points = require('./psow-trace');
const trace = {pitchTrace: {points, shape: 'linear'}};
module.exports = {
  program: 'psow', wav: 'vox01.wav', dataPanel: true,
  list: [
    {name: 'subno 2, full separation', preset: trace, parameters: {subno: 2}, automation: {separation: {value: 1}, balance: {value: 1}, hisuppress: {value: 0}}, argv: ['space', '/in.wav', '/out.wav', '/pitch.txt', '2', '1', '1', '0']},
    {name: 'subno 5, separation 0.6, hisuppress 0.5', preset: trace, parameters: {subno: 5}, automation: {separation: {value: .6}, balance: {value: 2}, hisuppress: {value: .5}}},
    {name: 'separation curve', preset: trace, parameters: {subno: 3}, automation: {separation: {curve: true, points: [[0, 0], [1.29923, 1]]}, balance: {value: .5}, hisuppress: {value: 0}}}
  ]
};
