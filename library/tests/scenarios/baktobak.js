module.exports = {
  wavs: ['mono-a.wav'],
  cases: [
    {name: 'defaults', mode: 1},
    {name: 'join 0.3, splice 5', mode: 1, params: {join: .3, splice: 5}},
    {name: 'join near end, splice 40', mode: 1, params: {join: 1.5, splice: 40}},
    {name: 'stereo', mode: 1, wavs: ['stereo.wav'], params: {join: .8}},
    {name: 'join before half splice (error)', mode: 1, params: {join: .004, splice: 10}},
    {name: 'join at end (error)', mode: 1, params: {join: 999}}
  ]
};
