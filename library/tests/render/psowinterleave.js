// Render scenarios for PSOW INTERLEAVE (tests/render.js). infile2 is vox01-low.wav; both traces are CDP's own.
const points = require('./psow-trace'), low = require('./psow-trace-low');
const preset = {pitchTrace: {points, shape: 'linear'}, pitchTrace2: {points: low, shape: 'linear'}};
const b = {selector: '#lsLoad1', file: 'vox01-low.wav', path: '/in2.wav'};
module.exports = {
  program: 'psow', wav: 'vox01.wav', dataPanel: true,
  list: [
    {name: 'alternate', auxWav: b, preset, parameters: {grplen: 1}, automation: {bias: {value: 0}, bal: {value: 1}, weight: {value: 1}}, argv: ['interleave', '/in.wav', '/in2.wav', '/out.wav', '/pitch.txt', '/pitch2.txt', '1', '0', '1', '1']},
    {name: 'grplen 2, bias 0.5', auxWav: b, preset, parameters: {grplen: 2}, automation: {bias: {value: .5}, bal: {value: 1}, weight: {value: 1}}},
    {name: 'weight 3, bias −1, bal 2', auxWav: b, preset, parameters: {grplen: 1}, automation: {bias: {value: -1}, bal: {value: 2}, weight: {value: 3}}},
    {name: 'weight curve', auxWav: b, preset, parameters: {grplen: 3}, automation: {bias: {value: 1}, bal: {value: .5}, weight: {curve: true, points: [[0, .25], [1.29923, 4]]}}}
  ]
};
