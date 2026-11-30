// Render scenarios for PSOW CHOP (tests/render.js). Outputs out.wav, out_001.wav …
const points = require('./psow-trace');
const trace = pairs => ({pitchTrace: {points, shape: 'linear'}, pairs});
module.exports = {
  program: 'psow', wav: 'vox01.wav', dataPanel: true, numberedWavs: true, collectPrefix: ['/out', '/out_'],
  list: [
    {name: 'two cuts', preset: trace('0.3 2\n0.8 1\n'), argv: ['chop', '/in.wav', '/out.wav', '/pitch.txt', '/pairs.txt'], fileCount: 3},
    {name: 'one cut, 5 grains', preset: trace('0.5 5\n'), fileCount: 2},
    {name: 'time in the first grain', preset: trace('0.01 1\n'), problem: /in or before the first grain/, waitProblem: true},
    {name: 'times out of order', preset: trace('0.8 1\n0.3 1\n'), problem: /Times must increase/}
  ]
};
