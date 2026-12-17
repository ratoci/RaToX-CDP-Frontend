// TRANSIT FILTERED render scenarios (shared helpers: transit-common.js).
const {scenarios, lohi} = require('./transit-common');
module.exports = scenarios([
  {name: 'mode 3, filtered copy made with filter lohi', mode: 3, parameters: {fdec: .8}, prep: [lohi('/in.wav', '/far.wav')],
    argv: ['filtered', '3', '/in.wav', '/far.wav', '/out.mmx', '1', '3', '24', '85', '0.9', '0.8']},
  {name: 'mode 1, own filtered file', mode: 1, auxWav: {file: 'mono-a.wav', selector: '#trfarFile', path: '/far.wav'}, prep: [],
    argv: ['filtered', '1', '/in.wav', '/far.wav', '/out.mmx', '1', '3', '24', '85', '0.9', '0.9']},
  {name: 'the stop-band must lie above the pass-band', mode: 1, preset: {transit: {pass: 2000, stop: 1500}}, problem: /stop-band must be above/}
]);
