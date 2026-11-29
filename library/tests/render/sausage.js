// Render scenarios for MODIFY SAUSAGE (tests/render.js).
// SAUSAGE seeds its random numbers from the clock: renders are compared by format only (random, randomLength).
module.exports = {
  program: 'modify', wav: 'mono-a.wav', dataPanel: true,
  list: [
    {name: 'two sources, defaults', random: true, randomLength: true, auxWav: {selector: '#lsLoad1', file: 'mono-b.wav', path: '/in2.wav'}},
    {name: 'two sources, pitch range and space range', random: true, randomLength: true, auxWav: {selector: '#lsLoad1', file: 'mono-b.wav', path: '/in2.wav'},
      parameters: {jitter: .2}, automation: {pitch: {value: -5}, hpitch: {value: 5}, space: {value: 0}, hspace: {value: 1}, velocity: {curve: true, points: [[0, 1], [2, .3]]}}},
    {name: 'one source only', problem: 'Load source 2: Source 2 (infile2).'},
    {name: 'stereo second source', auxWav: {selector: '#lsLoad1', file: 'stereo.wav', path: '/in2.wav'}, problem: 'Every source must have the same channel count (source 1: 1).'}
  ]
};
