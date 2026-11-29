// Render scenarios for DISTORT INTERPOLATE (tests/render.js).
module.exports = {
  program: 'distort', wav: 'mono-a.wav',
  list: [
    {name: 'multiplier 3', parameters: {}},
    {name: 'multiplier curve, skip', parameters: {skip: 5}, automation: {mult: {curve: true, points: [[0, 2], [1.5, 6]]}}}
  ]
};
