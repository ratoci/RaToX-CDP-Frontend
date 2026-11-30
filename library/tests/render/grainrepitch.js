// Render scenarios for GRAIN REPITCH (tests/render.js).
module.exports = {
  program: 'grain', wav: 'mono-a.wav', dataPanel: true,
  list: [
    {name: 'cycle', mode: 1, argv: ['repitch', '1', '/in.wav', '/out.wav', '/transp.txt', '-l0.3']},
    {name: 'every grain at every transposition', mode: 2, preset: {grainList: '0 -5 7'}}
  ]
};
