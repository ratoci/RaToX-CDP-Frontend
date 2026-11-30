// Render scenarios for PSOW STRETCH (tests/render.js). The pitch trace is CDP's own for vox01.wav (psow-trace.js).
const points = require('./psow-trace');
const trace = (extra = {}) => ({pitchTrace: {points, shape: 'linear', ...extra}});
module.exports = {
  program: 'psow', wav: 'vox01.wav', dataPanel: true,
  list: [
    {name: 'stretch 2, segcnt 1', preset: trace(), automation: {tstretch: {value: 2}}, parameters: {segcnt: 1}, argv: ['stretch', '/in.wav', '/out.wav', '/pitch.txt', '2', '1']},
    {name: 'stretch 0.5, segcnt 3', preset: trace(), automation: {tstretch: {value: .5}}, parameters: {segcnt: 3}},
    {name: 'stretch curve, curved trace', preset: trace({shape: 'curved'}), automation: {tstretch: {curve: true, points: [[0, .8], [1.29923, 3]]}}, parameters: {segcnt: 2}},
    {name: 'trace one octave down', preset: trace({points: points.map(([t, v]) => [t, v > 0 ? v / 2 : v])}), automation: {tstretch: {value: 1.5}}, parameters: {segcnt: 1}},
    {name: 'trace too short', preset: trace({points: points.filter(p => p[0] < 1)}), problem: /must lie within 0\.05 s of the end/}
  ]
};
