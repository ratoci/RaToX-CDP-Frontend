// Render scenarios for GRAIN REPOSITION (tests/render.js).
module.exports = {
  program: 'grain', wav: 'mono-a.wav', dataPanel: true,
  list: [
    {name: 'new times', argv: ['reposition', '/in.wav', '/out.wav', '/times.txt', '0', '-l0.3']},
    {name: 'offset', parameters: {offset: .5}}
  ]
};
