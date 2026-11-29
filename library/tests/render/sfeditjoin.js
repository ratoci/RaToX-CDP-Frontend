// Render scenarios for SFEDIT JOIN (tests/render.js).
module.exports = {
  program: 'sfedit', wav: 'mono-a.wav', dataPanel: true,
  list: [
    {name: 'two sounds', auxWavs: [{selector: '#lsAdd', file: 'mono-b.wav', path: '/in2.wav'}], argv: ['join', '/in.wav', '/in2.wav', '/out.wav', '-w15']},
    {name: 'three sounds, splices at both ends', auxWavs: [{selector: '#lsAdd', file: 'mono-b.wav', path: '/in2.wav'}, {selector: '#lsAdd', file: 'gaps.wav', path: '/in3.wav'}],
      parameters: {splice: 100, begin: true, end: true}, argv: ['join', '/in.wav', '/in2.wav', '/in3.wav', '/out.wav', '-w100', '-b', '-e']},
    {name: 'one sound only', problem: 'Load source 2: Sound 2 (infile2).'}
  ]
};
