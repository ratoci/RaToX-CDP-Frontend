// Render scenarios for DISTMORE BRIGHT (tests/render.js).
module.exports = {
  program: 'distmore', wav: 'mono-a.wav',
  list: [
    {name: 'mode 1', mode: 1, preset: {list: '0.1 0.4 0.7 1.0 1.3 1.6'}},
    {name: 'mode 2 decreasing, splice 5', mode: 2, preset: {list: '0.1 0.4 0.7 1.0 1.3 1.6'}, parameters: {dec: true, splice: 5}},
    {name: 'mode 3', mode: 3, preset: {list: '0.1 0.4 0.7 1.0 1.3 1.6'}}
  ]
};
