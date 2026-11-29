// Render scenarios for PREFIX SILENCE (tests/render.js).
module.exports = {
  program: 'prefix', wav: 'mono-a.wav',
  list: [
    {name: 'one second', argv: ['silence', '/in.wav', '/out.wav', '1']},
    {name: '0.25 s, stereo', wav: 'stereo.wav', parameters: {dur: .25}}
  ]
};
