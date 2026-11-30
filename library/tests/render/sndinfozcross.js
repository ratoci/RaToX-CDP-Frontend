// Render scenarios for SNDINFO ZCROSS (tests/render.js).
module.exports = {
  program: 'sndinfo', wav: 'mono-a.wav', textStdout: true,
  list: [
    {name: 'whole sound', argv: ['zcross', '/in.wav', '-s0']},
    {name: '0.2 to 1 s', parameters: {start: .2, end: 1}, argv: ['zcross', '/in.wav', '-s0.2', '-e1']},
    {name: 'noisy sound', wav: 'noisy.wav'}
  ]
};
