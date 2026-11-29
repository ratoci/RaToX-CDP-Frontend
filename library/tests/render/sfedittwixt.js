// Render scenarios for SFEDIT TWIXT (tests/render.js). Modes 2–3 and -r use a clock seed (TWIXT-002).
const b = {selector: '#lsAdd', file: 'mono-b.wav', path: '/in2.wav'};
module.exports = {
  program: 'sfedit', wav: 'mono-a.wav', dataPanel: true,
  list: [
    {name: 'in sequence', auxWavs: [b], preset: {list: '0 0.5 1 1.4'}, argv: ['twixt', '1', '/in.wav', '/in2.wav', '/out.wav', '/switch.txt', '10'], tables: {'/switch.txt': '0\n0.5\n1\n1.4\n'}},
    {name: 'permuted, 6 segments', mode: 2, auxWavs: [b], preset: {list: '0 0.3 0.6 0.9 1.2'}, parameters: {segcnt: 6}, random: true},
    {name: 'edit only: numbered files (TWIXT-001)', mode: 4, auxWavs: [b], preset: {list: '0 0.5 0.9 1.2'}, numberedWavs: true, collectPrefix: ['/out', '/ou'], fileCount: 4},
    {name: 'one switch time', auxWavs: [b], preset: {list: '0.5'}, problem: 'Place at least two switch times, in ascending order, within the first sound.'}
  ]
};
