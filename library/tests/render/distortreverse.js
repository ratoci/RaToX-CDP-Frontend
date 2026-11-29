// Render scenarios for DISTORT REVERSE (tests/render.js).
module.exports = {
  program: 'distort', wav: 'mono-a.wav',
  list: [
    {name: 'cyclecnt 4', parameters: {}},
    {name: 'cyclecnt curve', automation: {cyclecnt: {curve: true, points: [[0, 1], [1.5, 30]]}}}
  ]
};
