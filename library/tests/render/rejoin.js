// Render scenarios for REJOIN (tests/render.js). The inputs are made by ISOLATE-like cutting: here plain test sounds.
const b = {selector: '#lsAdd', file: 'mono-a.wav', path: '/in2.wav'};
module.exports = {
  program: 'rejoin', wav: 'mono-b.wav', dataPanel: true,
  list: [
    {name: 'mode 1', auxWavs: [b], argv: ['rejoin', '1', '/in.wav', '/in2.wav', '/out.wav']},
    {name: 'mode 2, gain, reversed', mode: 2, auxWavs: [b, {selector: '#lsAdd', file: 'gaps.wav', path: '/in3.wav'}], parameters: {gain: .5, reverse: true},
      argv: ['rejoin', '2', '/in.wav', '/in2.wav', '/in3.wav', '/out.wav', '-g0.5', '-r']}
  ]
};
