// Render scenarios for SNDINFO TIMEDIFF (tests/render.js).
module.exports = {
  program: 'sndinfo', wav: 'mono-a.wav', textStdout: true,
  list: [
    {name: 'two sounds', auxWav: {selector: '#lsLoad1', file: 'mono-b.wav', path: '/in2.wav'}, argv: ['timediff', '/in.wav', '/in2.wav']},
    {name: 'one sound', problem: /Load source 2/}
  ]
};
