// Render scenarios for SNDINFO TIMESMP (tests/render.js).
module.exports = {
  program: 'sndinfo', wav: 'stereo.wav', textStdout: true,
  list: [
    {name: '1 s', argv: ['timesmp', '/in.wav', '1']},
    {name: 'grouped, 0.25 s', parameters: {time: .25, grouped: true}}
  ]
};
