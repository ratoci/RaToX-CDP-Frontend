// Render scenarios for PSOW REINFORCE (tests/render.js). The pitch trace is CDP's own for vox01.wav (psow-trace.js).
const points = require('./psow-trace');
const trace = reinf => ({pitchTrace: {points, shape: 'linear'}, reinf});
module.exports = {
  program: 'psow', wav: 'vox01.wav', dataPanel: true,
  list: [
    {name: 'mode 1, harmonics 2 3 4', mode: 1, preset: trace('2 0.5\n3 0.3\n4 0.2\n'), parameters: {delay: 0, nodup: false}, argv: ['reinforce', '1', '/in.wav', '/out.wav', '/reinforce.txt', '/pitch.txt']},
    {name: 'mode 1, delay 20 ms, -s', mode: 1, preset: trace('2 0.5\n4 0.3\n'), parameters: {delay: 20, nodup: true}},
    {name: 'mode 2, weight 8', mode: 2, preset: trace('2.5 0.4\n3.7 0.2\n'), parameters: {weight: 8}},
    {name: 'repeated harmonic', mode: 1, preset: trace('2 0.5\n2 0.3\n'), parameters: {delay: 0}, problem: /is repeated/},
    {name: 'harmonic 1 in mode 2', mode: 2, preset: trace('1 0.5\n'), parameters: {weight: 4}, problem: /above 1/}
  ]
};
