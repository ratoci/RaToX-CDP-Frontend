// Render scenarios for GRAIN DUPLICATE (tests/render.js).
module.exports = {
  program: 'grain', wav: 'mono-a.wav', dataPanel: true,
  list: [
    {name: 'two copies', automation: {dupls: {value: 2}}, argv: ['duplicate', '/in.wav', '/out.wav', '2', '-l0.3']},
    {name: 'copies curve', automation: {dupls: {curve: true, points: [[0, 1], [2, 4]]}}}
  ]
};
