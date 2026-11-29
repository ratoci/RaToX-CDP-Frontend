// Render scenarios for SNDINFO CHANDIFF (tests/render.js). Printed result compared with a direct run.
module.exports = {
  program: 'sndinfo', wav: 'stereo.wav', textStdout: true,
  list: [
    {name: 'compare channels', argv: ['chandiff', '/in.wav']},
    {name: 'threshold and count', parameters: {thresh: .5, cnt: 5}},
    {name: 'mono refused', wav: 'mono-a.wav', problem: 'This process works only on stereo files.'}
  ]
};
