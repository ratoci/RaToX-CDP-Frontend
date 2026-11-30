// Render scenarios for PSOW FEATURES (tests/render.js). The pitch trace is CDP's own for vox01.wav (psow-trace.js).
const points = require('./psow-trace');
const trace = {pitchTrace: {points, shape: 'linear'}};
const fixed = (o = {}) => ({trans: {value: 0}, vibfrq: {value: 6.5}, vibdepth: {value: 0}, spectrans: {value: 0}, hoarse: {value: 0}, subno: {value: 0}, subamp: {value: .5}, fofstr: {value: 1}, ...o});
module.exports = {
  program: 'psow', wav: 'vox01.wav', dataPanel: true,
  list: [
    {name: 'mode 1, no change', mode: 1, preset: trace, parameters: {segcnt: 1, atten: 1}, automation: fixed(), argv: ['features', '1', '/in.wav', '/out.wav', '/pitch.txt', '1', '0', '6.5', '0', '0', '0', '1', '0', '0.5', '1']},
    {name: 'mode 1, trans 7', mode: 1, preset: trace, parameters: {segcnt: 1, atten: 1}, automation: fixed({trans: {value: 7}})},
    {name: 'mode 2, trans 7, subharmonic 2', mode: 2, preset: trace, parameters: {segcnt: 1, atten: .8}, automation: fixed({trans: {value: 7}, subno: {value: 2}})},
    {name: 'spectrans 5, vibrato', mode: 1, preset: trace, parameters: {segcnt: 2, atten: 1}, automation: fixed({spectrans: {value: 5}, vibdepth: {value: 1}})},
    {name: 'fof-stretching 4, -a', mode: 1, preset: trace, parameters: {segcnt: 1, atten: .3, alt: true}, automation: fixed({fofstr: {value: 4}})}
  ]
};
