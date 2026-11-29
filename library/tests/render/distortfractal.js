// Render scenarios for DISTORT FRACTAL (tests/render.js).
module.exports = {
  program: 'distort', wav: 'mono-a.wav',
  list: [
    {name: 'scaling 4', parameters: {}},
    {name: 'scaling and loudness curves, pre-attenuation', parameters: {pre: .5}, automation: {scaling: {curve: true, points: [[0, 2], [1.5, 16]]}, loudness: {curve: true, points: [[0, .2], [1.5, 1]]}}}
  ]
};
