// TRANSIT DOPLFILT render scenarios (shared helpers: transit-common.js).
const {scenarios, speed, lohi} = require('./transit-common');
module.exports = scenarios([
  {name: 'mode 3, all four sounds and one in-between sound made by CDP', mode: 3,
    prep: [speed('/dep.wav', -3), speed('/mid1.wav', -1.5), lohi('/in.wav', '/far.wav'), lohi('/dep.wav', '/depfar.wav')],
    argv: ['doplfilt', '3', '/in.wav', '/far.wav', '/dep.wav', '/depfar.wav', '/mid1.wav', '/out.mmx', '1', '3', '24', '85', '0.9', '0.9']},
  {name: 'mode 5 with three in-between sounds (TRANSIT-002 repaired)', mode: 5, parameters: {steps: 6}, preset: {transit: {shift: -6, mids: 3, midsMake: true}},
    prep: [speed('/dep.wav', -6), speed('/mid1.wav', -1.5), speed('/mid2.wav', -3), speed('/mid3.wav', -4.5), lohi('/in.wav', '/far.wav'), lohi('/dep.wav', '/depfar.wav')],
    argv: ['doplfilt', '5', '/in.wav', '/far.wav', '/dep.wav', '/depfar.wav', '/mid1.wav', '/mid2.wav', '/mid3.wav', '/out.mmx', '1', '3', '6', '10', '0.9', '0.9']}
]);
