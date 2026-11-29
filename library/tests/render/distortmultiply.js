// Render scenarios for DISTORT MULTIPLY (tests/render.js).
module.exports = {
  program: 'distort', wav: 'mono-a.wav',
  list: [
    {name: 'N 2', automation: {n: {value: 2}}},
    {name: 'N 4 smoothed', parameters: {smooth: true}, automation: {n: {value: 4}}},
    {name: 'N curve', automation: {n: {curve: true, points: [[0, 2], [1.5, 8]]}}}
  ]
};
