// Render scenarios for DISTORT PITCH (tests/render.js). CDP seeds its random generator from the clock (DISTORT-010). Float noise input, so the samples can be checked as floats.
module.exports = {
  program: 'distort', wav: 'mono-a.wav',
  list: [
    {name: 'octvary 0.5', random: true, randomLength: true, noise: 2},
    {name: 'octvary curve, cyclelen, skip', random: true, randomLength: true, noise: 2, parameters: {skip: 8}, automation: {octvary: {curve: true, points: [[0, .1], [1.5, 1]]}, cyclelen: {value: 16}}}
  ]
};
