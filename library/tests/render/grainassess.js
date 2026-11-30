// Render scenarios for GRAIN ASSESS (tests/render.js). Printed result compared with a direct run.
module.exports = {
  program: 'grain', wav: 'mono-a.wav', textStdout: true,
  list: [
    {name: 'assess', argv: ['assess', '/in.wav']},
    {name: 'gaps', wav: 'gaps.wav'}
  ]
};
