// Render scenarios for WAVEFORM MAKE (tests/render.js). Mono input only.
module.exports = {
  program: 'waveform', wav: 'mono-a.wav',
  list: [
    {name: '8 half-wavesets', argv: ['make', '1', '/in.wav', '/out.wav', '0.5', '8']},
    {name: '20 ms', mode: 2, parameters: {time: 1}},
    {name: 'on a sine', mode: 3, parameters: {dur: 10, balance: .5}},
    {name: 'stereo refused', wav: 'stereo.wav', problem: 'This process works only on mono files.'}
  ]
};
