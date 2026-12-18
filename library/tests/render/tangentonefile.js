// TANGENT ONEFILE render scenarios (shared helpers: tangent-common.js).
const {scenarios} = require('./tangent-common');
module.exports = scenarios([
  {name: 'angular tangent with jitter curve', mode: 1, zipWavs: ['render-src.wav'], automation: {jitter: {curve: true, points: [[0, 0], [3, .1]]}}},
  {name: 'skewed tangent, receding leftwards', mode: 2, zipWavs: ['render-src.wav'], parameters: {skew: .25, recede: true, left: true}}
]);
