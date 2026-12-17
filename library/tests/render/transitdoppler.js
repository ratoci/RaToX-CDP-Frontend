// TRANSIT DOPPLER render scenarios (shared helpers: transit-common.js).
const {scenarios, speed} = require('./transit-common');
module.exports = scenarios([
  {name: 'mode 2, departure and two in-between sounds made with modify speed', mode: 2, preset: {transit: {shift: -4, mids: 2, midsMake: true}},
    prep: [speed('/dep.wav', -4), speed('/mid1.wav', -1.333), speed('/mid2.wav', -2.667)],
    argv: ['doppler', '2', '/in.wav', '/dep.wav', '/mid1.wav', '/mid2.wav', '/out.mmx', '1.5', '3', '24', '85', '0.9']},
  {name: 'mode 1, own departure file, no in-between sounds', mode: 1, preset: {transit: {mids: 0}}, auxWav: {file: 'mono-a.wav', selector: '#trdepFile', path: '/dep.wav'}, prep: [],
    argv: ['doppler', '1', '/in.wav', '/dep.wav', '/out.mmx', '1', '3', '24', '85', '0.9']}
]);
