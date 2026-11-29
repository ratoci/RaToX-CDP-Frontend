// Render scenarios for DISTORT AVERAGE (tests/render.js).
module.exports = {
  program: 'distort', wav: 'mono-a.wav',
  list: [
    {name: 'cyclecnt 4', parameters: {}},
    {name: 'cyclecnt curve, maxwavelen, skip', parameters: {maxlen: .2, skip: 10}, automation: {cyclecnt: {curve: true, points: [[0, 2], [1, 20]]}}},
    {name: 'stereo blocked', wav: 'stereo.wav', problem: 'This process works only on mono files.'}
  ]
};
