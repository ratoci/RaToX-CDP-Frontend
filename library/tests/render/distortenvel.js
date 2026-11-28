// Render scenarios for DISTORT ENVEL (tests/render.js).
module.exports = {
  program: 'distort', wav: 'mono-a.wav',
  list: [
    {name: 'mode 1 rising, linear', mode: 1},
    {name: 'mode 2 falling, trough and exponent', mode: 2, parameters: {useTrof: true, useExp: true}, automation: {trof: {value: .3}, expon: {value: 2}}},
    {name: 'mode 3 troughed, cyclecnt curve', mode: 3, automation: {trof: {value: .2}, cyclecnt: {curve: true, points: [[0, 2], [1.5, 40]]}}},
    {name: 'mode 4 user envelope', mode: 4},
    {name: 'mode 1 exponent curve', mode: 1, parameters: {useExp: true}, automation: {expon: {curve: true, points: [[0, .2], [1.5, 5]]}}}
  ]
};
