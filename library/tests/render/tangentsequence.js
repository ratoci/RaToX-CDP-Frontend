// TANGENT SEQUENCE render scenarios (shared helpers: tangent-common.js). Both sounds are mono-b.wav: the ZIP must name the second one apart.
const {scenarios} = require('./tangent-common');
const aux = {selector: '#lsLoad1', file: 'mono-b.wav', path: '/in2.wav'}, zipWavs = ['render-src.wav', 'mono-b.wav'];
module.exports = scenarios([
  {name: 'angular tangent with jitter curve', mode: 1, auxWav: aux, zipWavs, automation: {jitter: {curve: true, points: [[0, 0], [3, .1]]}}},
  {name: 'skewed tangent', mode: 2, auxWav: aux, zipWavs, parameters: {skew: .25}}
]);
