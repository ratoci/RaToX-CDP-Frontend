// Render scenarios for SNDINFO FINDHOLE (tests/render.js).
module.exports = {
  program: 'sndinfo', wav: 'gaps.wav', textStdout: true,
  list: [
    {name: 'threshold 0.01', argv: ['findhole', '/in.wav', '-t0.01']},
    {name: 'digital silence only', parameters: {thresh: 0}}
  ]
};
