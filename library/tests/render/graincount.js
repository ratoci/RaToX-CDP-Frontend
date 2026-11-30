// Render scenarios for GRAIN COUNT (tests/render.js). Printed result compared with a direct run.
module.exports = {
  program: 'grain', wav: 'mono-a.wav', textStdout: true, dataPanel: true,
  list: [
    {name: 'default gate', argv: ['count', '/in.wav', '-l0.3']},
    {name: 'gate curve and flags', parameters: {blen: .5, minhole: .05, nolast: true}, automation: {gate: {curve: true, points: [[0, .2], [2, .4]]}}}
  ]
};
