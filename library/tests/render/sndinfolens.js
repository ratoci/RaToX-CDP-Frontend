// Render scenarios for SNDINFO LENS (tests/render.js).
module.exports = {
  program: 'sndinfo', wav: 'mono-a.wav', textStdout: true,
  list: [
    {name: 'one sound (LENS-001)', problem: /Load at least 2|Load source 2/},
    {name: 'two sounds', auxWavs: [{selector: '#lsAdd', file: 'mono-b.wav', path: '/in2.wav'}], argv: ['lens', '/in.wav', '/in2.wav']}
  ]
};
