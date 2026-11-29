// Render scenarios for SFEDIT EXCISES (tests/render.js).
module.exports = {
  program: 'sfedit', wav: 'mono-a.wav', dataPanel: true,
  list: [
    {name: 'two parts, seconds', argv: ['excises', '1', '/in.wav', '-f/out.wav', '/excise.txt', '-w15'], tables: {'/excise.txt': '0.3 0.5\n1 1.2\n'}},
    {name: 'grouped samples, stereo', wav: 'stereo.wav', mode: 3, preset: {regionText: '0.5 1\n2 2.4'}, tables: {'/excise.txt': '22050 44100\n88200 105840\n'}}
  ]
};
