// Render scenarios for SFEDIT MASKS (tests/render.js).
module.exports = {
  program: 'sfedit', wav: 'mono-a.wav', dataPanel: true,
  list: [
    {name: 'two masks, seconds', argv: ['masks', '1', '/in.wav', '-f/out.wav', '/masks.txt', '-w15'], tables: {'/masks.txt': '0.3 0.5\n1 1.2\n'}},
    {name: 'sample count', mode: 2, parameters: {splice: 2}, preset: {regionText: '0 0.25\n1.5 2'}, tables: {'/masks.txt': '0 11025\n66150 88200\n'}}
  ]
};
