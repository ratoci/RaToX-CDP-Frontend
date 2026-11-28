// Render scenarios for DISTSHIFT (tests/render.js).
module.exports = {
  program: 'distshift', wav: 'mono-a.wav',
  list: [
    {name: 'mode 1 group 1, shift 1', mode: 1},
    {name: 'mode 1 group 3, shift 2', mode: 1, parameters: {grpcnt: 3, shift: 2}},
    {name: 'mode 2 swap groups of 2', mode: 2, parameters: {grpcnt: 2}}
  ]
};
