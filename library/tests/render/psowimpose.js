// Render scenarios for PSOW IMPOSE (tests/render.js). infile2 is vox01-low.wav; the trace is CDP's own for vox01.
const points = require('./psow-trace');
const preset = {pitchTrace: {points, shape: 'linear'}};
const b = {selector: '#lsLoad1', file: 'vox01-low.wav', path: '/in2.wav'};
module.exports = {
  program: 'psow', wav: 'vox01.wav', dataPanel: true,
  list: [
    {name: 'depth 1', auxWav: b, preset, parameters: {wsize: 50, gate: -60}, automation: {depth: {value: 1}}, argv: ['impose', '/in.wav', '/in2.wav', '/out.wav', '/pitch.txt', '1', '50', '-60']},
    {name: 'depth curve, wsize 20, gate -40', auxWav: b, preset, parameters: {wsize: 20, gate: -40}, automation: {depth: {curve: true, points: [[0, .2], [1.29923, 1]]}}}
  ]
};
