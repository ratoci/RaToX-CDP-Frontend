// Render scenarios for PARTITION (tests/render.js). Numbered outputs from 0.
module.exports = {
  program: 'partition', wav: 'mono-a.wav', numberedWavs: true, collectPrefix: '/out',
  list: [
    {name: '3 files, 4 wavesets per block', argv: ['partition', '1', '/in.wav', '/out', '3', '4'], fileCount: 3},
    {name: '4 files, 0.1 s blocks, splice 5', mode: 2, parameters: {outcnt: 4, splice: 5}, fileCount: 4},
    {name: 'random block lengths', mode: 2, parameters: {rand: .5}, random: true},
    {name: 'stereo refused', wav: 'stereo.wav', problem: 'This process works only on mono files.'}
  ]
};
