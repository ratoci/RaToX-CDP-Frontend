// Render scenarios for SFEDIT JOINSEQ (tests/render.js).
const b = {selector: '#lsAdd', file: 'mono-b.wav', path: '/in2.wav'};
module.exports = {
  program: 'sfedit', wav: 'mono-a.wav', dataPanel: true,
  list: [
    {name: 'pattern', auxWavs: [b], argv: ['joinseq', '/in.wav', '/in2.wav', '/out.wav', '/pattern.txt', '-w15'], tables: {'/pattern.txt': '1 2 1 1 2'}},
    {name: 'maxlen 3', auxWavs: [b], parameters: {maxlen: 3, end: true}, argv: ['joinseq', '/in.wav', '/in2.wav', '/out.wav', '/pattern.txt', '-w15', '-m3', '-e']},
    {name: 'pasted pattern', auxWavs: [b], paste: {path: '/pattern.txt', text: '2 2 1\n'}, tables: {'/pattern.txt': '2 2 1\n'}},
    {name: 'pattern names a missing sound', auxWavs: [b], preset: {dataText: '1 3'}, problem: 'Pattern value 3 is not a sound number (1–2).'}
  ]
};
