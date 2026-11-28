// Render scenarios for DISTORT PITCH (tests/render.js). CDP seeds its random generator from the clock (DISTORT-010).
module.exports = {
  program: 'distort', wav: 'mono-a.wav',
  list: [
    {name: 'octvary 0.5', random: true},
    {name: 'octvary curve, cyclelen, skip', random: true, parameters: {skip: 8}, automation: {octvary: {curve: true, points: [[0, .1], [1.5, 1]]}, cyclelen: {value: 16}}}
  ]
};
