// Render scenarios for PSOW SPLIT (tests/render.js). The pitch trace is CDP's own for vox01.wav (psow-trace.js).
const points = require('./psow-trace');
const trace = {pitchTrace: {points, shape: 'linear'}};
module.exports = {
  program: 'psow', wav: 'vox01.wav', dataPanel: true,
  list: [
    {name: 'subharmno 4, up 12', preset: trace, parameters: {subno: 4, uptrans: 12, balance: 1}, argv: ['split', '/in.wav', '/out.wav', '/pitch.txt', '4', '12', '1']},
    {name: 'subharmno 8, up 24, balance 3', preset: trace, parameters: {subno: 8, uptrans: 24, balance: 3}},
    {name: 'subharmno 4, up 7, balance 0.5', preset: trace, parameters: {subno: 4, uptrans: 7, balance: .5}}
  ]
};
