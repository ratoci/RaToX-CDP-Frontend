// Render scenarios for NEWTEX (tests/render.js). Random: compared by format only.
module.exports = {
  program: 'newtex', wav: 'mono-a.wav', dataPanel: true,
  list: [
    {name: 'transpositions', mode: 1, random: true, randomLength: true},
    {name: 'two sources', mode: 2, random: true, randomLength: true, auxWav: {selector: '#lsLoad1', file: 'mono-b.wav', path: '/in2.wav'}},
    {name: 'drunken walk', mode: 3, random: true, randomLength: true},
    {name: '8 channels, rotating', mode: 1, random: true, randomLength: true, parameters: {chans: 8, stype: 3, rot: 1}},
    {name: 'spacetype needs 8 channels', mode: 1, parameters: {stype: 3}, problem: 'Spacetypes 1–14 need 8 output channels (chans 8).'}
  ]
};
