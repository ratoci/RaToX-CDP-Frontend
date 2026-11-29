// Render scenarios for DISTORT REFORM (tests/render.js).
module.exports = {
  program: 'distort', wav: 'mono-a.wav',
  list: [1, 2, 3, 4, 5, 6, 7].map(mode => ({name: 'mode ' + mode, mode})).concat([
    {name: 'mode 8 exaggerate', mode: 8},
    {name: 'mode 8 exaggeration curve', mode: 8, automation: {exag: {curve: true, points: [[0, .3], [1.5, 3]]}}}
  ])
};
