// Render scenarios for DISTORT DIVIDE (tests/render.js).
module.exports = {
  program: 'distort', wav: 'mono-a.wav',
  list: [
    {name: 'N 2', automation: {n: {value: 2}}},
    {name: 'N 3 interpolated', parameters: {interp: true}, automation: {n: {value: 3}}},
    {name: 'N curve', automation: {n: {curve: true, points: [[0, 2], [1.5, 6]]}}}
  ]
};
