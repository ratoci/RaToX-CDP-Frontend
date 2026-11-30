// Render scenarios for SEARCH SIGSTART (tests/render.js).
module.exports = {
  program: 'search', wav: 'gaps.wav', textStdout: true,
  list: [
    {name: 'one sound (SIGSTART-001)', problem: /Load at least 2|Load source 2/},
    {name: 'two sounds', argv: ['sigstart', '/in.wav', '/in2.wav'], auxWavs: [{selector: '#lsAdd', file: 'mono-b.wav', path: '/in2.wav'}]}
  ]
};
