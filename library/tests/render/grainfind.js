// Render scenarios for GRAIN FIND (tests/render.js). Text file compared with a direct run.
module.exports = {
  program: 'grain', wav: 'mono-a.wav', dataPanel: true,
  list: [
    {name: 'default gate', argv: ['find', '/in.wav', '/out.txt', '-l0.3']},
    {name: 'window tracking', parameters: {winsize: .02, minhole: .04}}
  ]
};
