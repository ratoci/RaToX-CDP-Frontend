// Render scenarios for SFEDIT JOINDYN (tests/render.js).
const b = {selector: '#lsAdd', file: 'mono-b.wav', path: '/in2.wav'};
module.exports = {
  program: 'sfedit', wav: 'mono-a.wav', dataPanel: true,
  list: [
    {name: 'pattern with levels', auxWavs: [b], argv: ['joindyn', '/in.wav', '/in2.wav', '/out.wav', '/pattern.txt', '-w15'], tables: {'/pattern.txt': '1 0.5\n2 0.75\n2 1\n1 0.6\n1 0.3'}},
    {name: 'decimal splice (SFEDIT-008)', auxWavs: [b], parameters: {splice: 20.5, begin: true}},
    {name: 'level out of range', auxWavs: [b], preset: {dataText: '1 0.5\n2 1.5'}, problem: 'Pattern line 2: the level must be 0–1.'}
  ]
};
