// Render scenarios for GRAIN TIMEWARP (tests/render.js).
module.exports = {
  program: 'grain', wav: 'mono-a.wav', dataPanel: true,
  list: [
    {name: 'stretch 2', automation: {tstretch: {value: 2}}, argv: ['timewarp', '/in.wav', '/out.wav', '2', '-l0.3']},
    {name: 'stretch curve', automation: {tstretch: {curve: true, points: [[0, .5], [2, 3]]}}}
  ]
};
