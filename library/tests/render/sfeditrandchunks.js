// Render scenarios for SFEDIT RANDCHUNKS (tests/render.js). Random positions (clock seed): command, count and format only.
module.exports = {
  program: 'sfedit', wav: 'mono-a.wav', numberedWavs: true, collectPrefix: '/i',
  list: [
    {name: 'four random chunks', argv: ['randchunks', '/in.wav', '4', '0.2'], random: true, fileCount: 4},
    {name: 'linear, from start, max length', parameters: {count: 3, linear: true, start: true, maxchunk: 0.6}, random: true, fileCount: 3}
  ]
};
