// Render scenarios for SNDINFO SMPTIME (tests/render.js).
module.exports = {
  program: 'sndinfo', wav: 'stereo.wav', textStdout: true,
  list: [
    {name: '44100 samples', argv: ['smptime', '/in.wav', '44100']},
    {name: 'grouped', parameters: {count: 22050, grouped: true}}
  ]
};
