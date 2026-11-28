// Render scenarios for DISTORT OMIT (tests/render.js).
module.exports = {
  program: 'distort', wav: 'mono-a.wav',
  list: [
    {name: '1 in 2', parameters: {}},
    {name: 'A curve of 5', parameters: {b: 5}, automation: {a: {curve: true, points: [[0, 1], [1.5, 4]]}}},
    {name: 'A not below B', parameters: {b: 3}, automation: {a: {value: 3}}, problem: 'A must always be less than B.'}
  ]
};
