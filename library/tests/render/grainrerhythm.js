// Render scenarios for GRAIN RERHYTHM (tests/render.js).
module.exports = {
  program: 'grain', wav: 'mono-a.wav', dataPanel: true,
  list: [
    {name: 'cycle', mode: 1, argv: ['rerhythm', '1', '/in.wav', '/out.wav', '/mult.txt', '-l0.3']},
    {name: 'every multiplier', mode: 2, preset: {grainList: '1 2'}}
  ]
};
