// Render scenarios for SNDINFO LEN (tests/render.js).
module.exports = {
  program: 'sndinfo', wav: 'mono-a.wav', textStdout: true,
  list: [
    {name: 'len', argv: ['len', '/in.wav']},
    {name: 'len of another sound', wav: 'gaps.wav'}
  ]
};
