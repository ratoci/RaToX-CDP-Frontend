const lane = (value, points) => points ? {curve: true, value: points[0][1], points} : {curve: false, value};
module.exports = {
  wavs: ['mono-a.wav'],
  cases: [
    {name: 'defaults'},
    {name: 'fixed 3x, 80 ms', automation: {lanes: {ratio: lane(3), clip: lane(80)}}},
    {name: 'ratio and clip curves', automation: {lanes: {ratio: lane(1.5, [[0, 1.5], [2, 6]]), clip: lane(200, [[0, 200], [1, 40], [2, 120]])}}},
    {name: 'stereo', wavs: ['stereo.wav'], automation: {lanes: {ratio: lane(2.5)}}},
    {name: 'clip out of range (error)', automation: {lanes: {clip: lane(5)}}}
  ]
};
