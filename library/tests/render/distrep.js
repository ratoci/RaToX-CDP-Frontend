// Render scenarios for DISTREP (tests/render.js).
module.exports = {
  program: 'distrep', wav: 'mono-a.wav',
  list: [
    {name: 'mode 1 defaults', mode: 1},
    {name: 'mode 2 multiplier 3, 4 cycles, skip, splice 5', mode: 2, parameters: {skip: 10, splice: 5}, automation: {mult: {value: 3}, cyclecnt: {value: 4}}},
    {name: 'mode 1 multiplier curve', mode: 1, automation: {mult: {curve: true, points: [[0, 2], [2, 6]]}}}
  ]
};
