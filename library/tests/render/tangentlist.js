// TANGENT LIST render scenarios (shared helpers: tangent-common.js).
const {scenarios} = require('./tangent-common');
const aux = {selector: '#lsLoad1', file: 'mono-b.wav', path: '/in2.wav'}, zipWavs = ['render-src.wav', 'mono-b.wav'];
module.exports = scenarios([
  {name: 'angular tangent with jitter curve', mode: 1, auxWav: aux, zipWavs, listFile: 'render-src.wav\nmono-b.wav\n', automation: {jitter: {curve: true, points: [[0, 0], [3, .1]]}}},
  {name: 'skewed tangent, list order reversed', mode: 2, auxWav: aux, zipWavs, listFile: 'mono-b.wav\nrender-src.wav\n', parameters: {skew: .25}, paste: {path: '/sources.txt', text: '/in2.wav\n/in.wav\n'}},
  {name: 'invalid input list', mode: 1, auxWav: aux, paste: {path: '/sources.txt', text: '/in.wav\n/missing.wav\n'}, problem: /at least two staged/}
]);
