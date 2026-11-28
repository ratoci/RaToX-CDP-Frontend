// Render scenarios for DISTORT REPLACE (tests/render.js).
module.exports = {
  program: 'distort', wav: 'mono-a.wav',
  list: [
    {name: 'cyclecnt 4', parameters: {}},
    {name: 'cyclecnt curve, skip', parameters: {skip: 3}, automation: {cyclecnt: {curve: true, points: [[0, 2], [1.5, 20]]}}}
  ]
};
