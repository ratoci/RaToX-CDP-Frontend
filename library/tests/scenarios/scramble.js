module.exports = {
  wavs: ['mono-a.wav'],
  cases: [
    {name: 'mode 1 defaults, seed 3', mode: 1, params: {seed: 3}},
    {name: 'mode 2 defaults, seed 5', mode: 2, params: {seed: 5}},
    {name: 'mode 1 begin and end kept, splice 8', mode: 1, params: {seed: 11, splice: 8, begin: true, endAt: true, min: .05, max: .3, length: 6}},
    {name: 'mode 2 scatter 2, seed 4', mode: 2, params: {seed: 4, scatter: 2, segment: .12, length: 3.5}},
    {name: 'stereo mode 1', mode: 1, wavs: ['stereo.wav'], params: {seed: 9}},
    {name: 'min above max (error)', mode: 1, params: {min: .4, max: .2}},
    {name: 'shortest chunk below two splices (error)', mode: 1, params: {min: .04, splice: 30}},
    {name: 'scatter above chunk count (error)', mode: 2, params: {scatter: 5000}}
  ]
};
