// Render scenarios for SNDINFO MAXI (tests/render.js). Compares the written levels file.
module.exports = {
  program: 'sndinfo', wav: 'mono-a.wav',
  list: [
    {name: 'two sounds', auxWav: {selector: '#lsLoad1', file: 'mono-b.wav', path: '/in2.wav'}, argv: ['maxi', '/in.wav', '/in2.wav', '/out.txt']},
    {name: 'three sounds', auxWavs: [{selector: '#lsLoad1', file: 'mono-b.wav', path: '/in2.wav'}, {selector: '#lsAdd', file: 'gaps.wav', path: '/in3.wav'}]},
    {name: 'one sound', problem: /Load source 2/}
  ]
};
