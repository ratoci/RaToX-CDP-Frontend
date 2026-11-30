// Render scenarios for PSOW SYNTH (tests/render.js). The pitch trace is CDP's own for vox01.wav (psow-trace.js).
const points = require('./psow-trace');
const trace = osc => ({pitchTrace: {points, shape: 'linear'}, ...(osc ? {osc} : {})});
module.exports = {
  program: 'psow', wav: 'vox01.wav', dataPanel: true,
  list: [
    {name: 'mode 1, three oscillators', mode: 1, preset: trace('220 0.5\n330 0.3\n440 0.2\n'), automation: {depth: {value: 1}}, argv: ['synth', '1', '/in.wav', '/out.wav', '/osc.txt', '/pitch.txt', '1']},
    {name: 'mode 2, MIDI, depth 0.5', mode: 2, preset: trace('57 0.5\n64 -10dB\n'), automation: {depth: {value: .5}}},
    {name: 'mode 4, varibank MIDI', mode: 4, preset: trace('0 57 0.5 64 0.3\n1 69 0.5 76 0.2\n'), automation: {depth: {value: 1}}},
    {name: 'mode 5, noise', mode: 5, preset: trace(), automation: {depth: {value: 1}}, argv: ['synth', '5', '/in.wav', '/out.wav', '/pitch.txt', '1']},
    {name: 'MIDI out of range', mode: 2, preset: trace('220 0.5\n'), automation: {depth: {value: 1}}, problem: /MIDI pitch must be/}
  ]
};
