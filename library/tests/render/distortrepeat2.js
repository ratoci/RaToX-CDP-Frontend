// Render scenarios for DISTORT REPEAT2 (tests/render.js).
module.exports = {
  program: 'distort', wav: 'mono-a.wav',
  list: [
    {name: 'multiplier 2', parameters: {}},
    {name: 'groups of 3, multiplier curve, skip', parameters: {skip: 4}, automation: {cyclecnt: {value: 3}, mult: {curve: true, points: [[0, 2], [1.5, 5]]}}}
  ]
};
