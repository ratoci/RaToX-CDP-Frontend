// Render scenarios for SNDINFO SUMLEN (tests/render.js).
module.exports = {
  program: 'sndinfo', wav: 'mono-a.wav', textStdout: true,
  list: [
    {name: 'two sounds, default splice', auxWav: {selector: '#lsLoad1', file: 'mono-b.wav', path: '/in2.wav'}, argv: ['sumlen', '/in.wav', '/in2.wav']},
    {name: 'no splice', auxWav: {selector: '#lsLoad1', file: 'mono-b.wav', path: '/in2.wav'}, parameters: {splice: 0}, argv: ['sumlen', '/in.wav', '/in2.wav', '-s0']},
    {name: 'one sound', problem: /Load source 2/}
  ]
};
