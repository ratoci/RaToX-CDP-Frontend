// Render scenarios for PSOW STRTRANS (tests/render.js). The pitch trace is CDP's own for vox01.wav (psow-trace.js).
const points = require('./psow-trace');
const trace = (extra = {}) => ({pitchTrace: {points, shape: 'linear', ...extra}});
module.exports = {
  program: 'psow', wav: 'vox01.wav', dataPanel: true,
  list: [
    {name: 'stretch 2, trans 0', preset: trace(), automation: {tstretch: {value: 2}, trans: {value: 0}}, parameters: {segcnt: 1}, argv: ['strtrans', '/in.wav', '/out.wav', '/pitch.txt', '2', '1', '0']},
    {name: 'stretch 3, segcnt 2, trans 12', preset: trace(), automation: {tstretch: {value: 3}, trans: {value: 12}}, parameters: {segcnt: 2}},
    {name: 'trans curve', preset: trace(), automation: {tstretch: {value: 1.5}, trans: {curve: true, points: [[0, -7], [1.29923, 7]]}}, parameters: {segcnt: 1}}
  ]
};
