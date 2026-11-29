// Render scenarios for DISTORT TELESCOPE (tests/render.js).
module.exports = {
  program: 'distort', wav: 'mono-a.wav',
  list: [
    {name: 'to longest', parameters: {}},
    {name: 'to average, curve, skip', parameters: {avg: true, skip: 6}, automation: {cyclecnt: {curve: true, points: [[0, 2], [1.5, 10]]}}}
  ]
};
