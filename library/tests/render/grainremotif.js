// Render scenarios for GRAIN REMOTIF (tests/render.js).
module.exports = {
  program: 'grain', wav: 'mono-a.wav', dataPanel: true,
  list: [
    {name: 'cycle', mode: 1, argv: ['remotif', '1', '/in.wav', '/out.wav', '/transpmult.txt', '-l0.3']},
    {name: 'every pair', mode: 2, preset: {grainList: '0 1\n7 0.5'}}
  ]
};
