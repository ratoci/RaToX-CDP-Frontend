// Render scenarios for SNDINFO PROPS (tests/render.js).
module.exports = {
  program: 'sndinfo', wav: 'mono-a.wav', textStdout: true,
  list: [
    {name: 'props', argv: ['props', '/in.wav']},
    {name: 'props of another sound', wav: 'gaps.wav'}
  ]
};
