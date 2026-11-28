// Render scenarios for DISTORT HARMONIC (tests/render.js).
module.exports = {
  program: 'distort', wav: 'mono-a.wav',
  list: [
    {name: 'two harmonics', parameters: {}},
    {name: 'pre-attenuation 1 (omitted)', parameters: {pre: 1}, preset: {dataText: '2 0.3\n5 0.1\n9 0.05\n'}}
  ]
};
