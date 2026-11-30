// Render scenarios for PSOW DELETE (tests/render.js). The pitch trace is CDP's own for vox01.wav (psow-trace.js).
const points = require('./psow-trace');
const trace = (extra = {}) => ({pitchTrace: {points, shape: 'linear', ...extra}});
module.exports = {
  program: 'psow', wav: 'vox01.wav', dataPanel: true,
  list: [
    {name: 'keep 1 in 2, segcnt 1', preset: trace(), automation: {propkeep: {value: 2}}, parameters: {segcnt: 1}, argv: ['delete', '/in.wav', '/out.wav', '/pitch.txt', '2', '1']},
    {name: 'keep 1 in 3, segcnt 5', preset: trace(), automation: {propkeep: {value: 3}}, parameters: {segcnt: 5}},
    {name: 'propkeep curve', preset: trace(), automation: {propkeep: {curve: true, points: [[0, 2], [1.29923, 8]]}}, parameters: {segcnt: 2}}
  ]
};
