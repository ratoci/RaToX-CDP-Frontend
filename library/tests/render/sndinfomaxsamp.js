// Render scenarios for SNDINFO MAXSAMP (tests/render.js).
module.exports = {
  program: 'sndinfo', wav: 'mono-a.wav', textStdout: true,
  list: [
    {name: 'maxsamp', argv: ['maxsamp', '/in.wav']},
    {name: 'maxsamp of another sound', wav: 'gaps.wav'},
    {name: 'forced scan', parameters: {force: true}, argv: ['maxsamp', '/in.wav', '-f']}
  ]
};
