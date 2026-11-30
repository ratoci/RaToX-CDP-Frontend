// Render scenarios for ENVCUT (tests/render.js). Numbered outputs from 0 (ENVCUT-002).
module.exports = {
  program: 'envcut', wav: 'mono-a.wav', dataPanel: true, numberedWavs: true, collectPrefix: '/out',
  list: [
    {name: 'adjacent 0.3 s segments', automation: {envlen: {value: .3}}, argv: ['envcut', '1', '/in.wav', '/out', '0.3', '20', '1']},
    {name: 'every 0.5 s, limit 60 dB', mode: 2, parameters: {limit: 60}, automation: {envlen: {value: .3}, step: {value: .5}}},
    {name: 'fast decay, rising attack', automation: {envlen: {value: .4}, exp: {value: 4}, attack: {curve: true, points: [[0, 5], [2, 50]]}}},
    {name: 'stereo refused', wav: 'stereo.wav', problem: 'This process works only on mono files.'}
  ]
};
