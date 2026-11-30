// Render scenarios for SILEND (tests/render.js).
module.exports = {
  program: 'silend', wav: 'mono-a.wav',
  list: [
    {name: 'one second of silence', argv: ['silend', '1', '/in.wav', '/out.wav', '1']},
    {name: 'output 3 s long, stereo', wav: 'stereo.wav', mode: 2, parameters: {outdur: 3}}
  ]
};
