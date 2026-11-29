// Render scenarios for DISTORT DELETE (tests/render.js).
module.exports = {
  program: 'distort', wav: 'mono-a.wav',
  list: [
    {name: 'mode 1 keep first of 3', mode: 1, automation: {cyclecnt: {value: 3}}},
    {name: 'mode 2 keep loudest, skip 20', mode: 2, parameters: {skip: 20}},
    {name: 'mode 3 delete quietest, cyclecnt curve', mode: 3, automation: {cyclecnt: {curve: true, points: [[0, 2], [1.5, 12]]}}},
    {name: 'stereo blocked', wav: 'stereo.wav', problem: 'This process works only on mono files.'}
  ]
};
