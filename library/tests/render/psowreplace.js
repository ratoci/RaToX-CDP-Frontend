// Render scenarios for PSOW REPLACE (tests/render.js). infile2 is vox01-low.wav (vox01 at 0.8 × speed); both traces are CDP's own.
const points = require('./psow-trace'), low = require('./psow-trace-low');
const preset = {pitchTrace: {points, shape: 'linear'}, pitchTrace2: {points: low, shape: 'linear'}};
const b = {selector: '#lsLoad1', file: 'vox01-low.wav', path: '/in2.wav'};
module.exports = {
  program: 'psow', wav: 'vox01.wav', dataPanel: true,
  list: [
    {name: 'grpcnt 1', auxWav: b, preset, parameters: {grpcnt: 1}, argv: ['replace', '/in.wav', '/in2.wav', '/out.wav', '/pitch.txt', '/pitch2.txt', '1']},
    {name: 'grpcnt 5', auxWav: b, preset, parameters: {grpcnt: 5}}
  ]
};
