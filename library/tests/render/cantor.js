// Render scenarios for CANTOR SET (tests/render.js). Numbered outputs from 0, one per stage.
module.exports = {
  program: 'cantor', wav: 'mono-a.wav', numberedWavs: true, collectPrefix: '/out',
  list: [
    {name: 'percentage holes, 4 stages', argv: ['set', '1', '/in.wav', '/out.wav', '33', '0.1', '0.5', '5', '8'], fileCount: 4},
    {name: 'fixed holes, extended', mode: 2, parameters: {holedur: .3, extend: true, maxdur: 6}},
    {name: 'vibrato layers', mode: 3, parameters: {layercnt: 3, holelev: .2}},
    {name: 'stereo refused', wav: 'stereo.wav', problem: 'This process works only on mono files.'}
  ]
};
