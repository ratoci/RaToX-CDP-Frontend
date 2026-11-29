// Render scenarios for DISTORT FILTER (tests/render.js).
module.exports = {
  program: 'distort', wav: 'mono-a.wav',
  list: [
    {name: 'mode 1 omit below 300 Hz', mode: 1, automation: {freq: {value: 300}}},
    {name: 'mode 2 omit above, curve', mode: 2, automation: {freq: {curve: true, points: [[0, 300], [1.5, 3000]]}}},
    {name: 'mode 3 band, skip', mode: 3, parameters: {skip: 10}, automation: {freq1: {value: 150}, freq2: {value: 1500}}},
    {name: 'mode 3 crossing blocked', mode: 3, automation: {freq1: {value: 2000}, freq2: {value: 1500}}, problem: 'freq1 must stay below freq2 (DISTORT-005).'}
  ]
};
