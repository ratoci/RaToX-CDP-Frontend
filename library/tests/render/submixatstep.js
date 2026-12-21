const {out, config} = require('./submix-mixfile-helpers');
const cmd = ['atstep', 'mono-a.wav', 'stereo.wav', out];
module.exports = config({list: [
  {name: 'fixed entry step', parameters: {step: .3}, argv: [...cmd, '0.3'], times: [0, .3]},
  {name: 'zero step', argv: [...cmd, '0'], times: [0, 0]},
  {name: 'maximum native step', parameters: {step: 10000}, argv: [...cmd, '10000'], times: [0, 10000]},
  {name: 'negative step', parameters: {step: -.1}, problem: /requires a value between 0 and 10000/},
  {name: 'step past maximum', parameters: {step: 10001}, problem: /requires a value between 0 and 10000/},
  {name: 'one sound is insufficient', sounds: ['mono-a.wav'], problem: 'Load at least 2 sounds (CDP requires this many input files).'}
]});
