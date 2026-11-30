// Render scenarios for GRAIN NOISE_EXTEND (tests/render.js). mono-a.wav has no noise: CDP refuses it.
module.exports = {
  program: 'grain', wav: 'noisy.wav',
  list: [
    {name: 'extend noise', argv: ['noise_extend', '/in.wav', '/out.wav', '3', '6000', '5', '1']},
    {name: 'noise only, gate', parameters: {only: true, sgate: .05, dur: 2}}
  ]
};
