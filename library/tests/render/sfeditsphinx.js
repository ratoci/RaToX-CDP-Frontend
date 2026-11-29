// Render scenarios for SFEDIT SPHINX (tests/render.js). Modes 2–3 and -r use a clock seed.
const b = {selector: '#lsAdd', file: 'mono-b.wav', path: '/in2.wav'};
module.exports = {
  program: 'sfedit', wav: 'mono-a.wav', dataPanel: true,
  list: [
    {name: 'in sequence', auxWavs: [b], argv: ['sphinx', '1', '/in.wav', '/in2.wav', '/out.wav', '/switch.txt', '10'], tables: {'/switch.txt': '0 0\n0.4 0.2\n0.8 0.5\n1.2 0.9\n1.4 1.3'}},
    {name: 'random choice, weight 3', mode: 3, auxWavs: [b], parameters: {segcnt: 10, weight: 3}, random: true},
    {name: 'wrong column count', auxWavs: [b], preset: {dataText: '0\n0.5\n1'}, problem: 'Switch times, row 1: one time per sound (2 columns).'}
  ]
};
