// Render scenarios for PSOW DUPL (tests/render.js). The pitch trace is CDP's own for vox01.wav (psow-trace.js).
const points = require('./psow-trace');
const trace = (extra = {}) => ({pitchTrace: {points, shape: 'linear', ...extra}});
module.exports = {
  program: 'psow', wav: 'vox01.wav', dataPanel: true,
  list: [
    {name: 'repeat 3, segcnt 1', preset: trace(), automation: {repeats: {value: 3}}, parameters: {segcnt: 1}, argv: ['dupl', '/in.wav', '/out.wav', '/pitch.txt', '3', '1']},
    {name: 'repeat 2, segcnt 4, step trace', preset: trace({shape: 'step'}), automation: {repeats: {value: 2}}, parameters: {segcnt: 4}},
    {name: 'repeat curve', preset: trace(), automation: {repeats: {curve: true, points: [[0, 2], [1.29923, 6]]}}, parameters: {segcnt: 1}}
  ]
};
