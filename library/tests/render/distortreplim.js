// Render scenarios for DISTORT REPLIM (tests/render.js).
module.exports = {
  program: 'distort', wav: 'mono-a.wav',
  list: [
    {name: 'below 1000 Hz', parameters: {}},
    {name: 'below 600 Hz, groups of 2', parameters: {hilim: 600}, automation: {cyclecnt: {value: 2}, mult: {value: 3}}}
  ]
};
