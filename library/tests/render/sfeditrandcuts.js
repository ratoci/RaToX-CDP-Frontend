// Render scenarios for SFEDIT RANDCUTS (tests/render.js). Random lengths (clock seed): command and format only.
module.exports = {
  program: 'sfedit', wav: 'mono-a.wav', numberedWavs: true, collectPrefix: '/in_',
  list: [
    {name: 'average 0.3 s', argv: ['randcuts', '/in.wav', '0.3', '1'], random: true},
    {name: 'more scatter', parameters: {chunklen: 0.3, scatter: 4}, random: true}
  ]
};
