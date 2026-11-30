// Render scenarios for GRAIN REVERSE (tests/render.js).
module.exports = {
  program: 'grain', wav: 'mono-a.wav', dataPanel: true,
  list: [
    {name: 'reverse', argv: ['reverse', '/in.wav', '/out.wav', '-l0.3']},
    {name: 'ignore last grain', parameters: {nolast: true}}
  ]
};
