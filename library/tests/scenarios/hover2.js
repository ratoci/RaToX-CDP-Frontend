const lane = (value, points) => points ? {curve: true, value: points[0][1], points} : {curve: false, value};
module.exports = {
  wavs: ['mono-a.wav'],
  cases: [
    {name: 'defaults'},
    {name: 'location and frequency curves, -s -n', params: {stepped: true, normalise: true}, automation: {duration: 5, lanes: {loc: lane(.2, [[0, .2], [5, 1.8]]), frq: lane(40, [[0, 40], [5, 220]]), frqrand: lane(.2), locrand: lane(.1)}}},
    {name: 'duration 100', automation: {duration: 100}},
    {name: 'duration over 100 (error)', automation: {duration: 120}},
    {name: 'frequency too low (error)', automation: {lanes: {frq: lane(.1)}}}
  ]
};
