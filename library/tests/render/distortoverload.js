// Render scenarios for DISTORT OVERLOAD (tests/render.js).
module.exports = {
  program: 'distort', wav: 'mono-a.wav',
  list: [
    {name: 'mode 1 noise', mode: 1},
    {name: 'mode 2 waveform, curves', mode: 2, automation: {clip: {curve: true, points: [[0, .1], [1.5, .6]]}, freq: {value: 220}}}
  ]
};
