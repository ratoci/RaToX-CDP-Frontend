const lane = (value, points) => points ? {curve: true, value: points[0][1], points} : {curve: false, value};
module.exports = {
  wavs: ['mono-a.wav'],
  cases: [
    {name: 'four cuts, defaults', extra: {list: '0.3 0.7 1.1 1.5'}},
    {name: 'joins 3, silence, seed 9', params: {joins: 3, sil: .3, min: .05, max: .2, seed: 9}, extra: {list: '0.25 0.6 1 1.4 1.75'}},
    {name: 'silence 0 writes silmin/silmax 0', params: {sil: 0, min: .3, max: .9, seed: 4}, extra: {list: '0.4 0.9 1.3'}},
    {name: 'curves, mindur, perm', params: {mindur: 30, perm: true, seed: 2}, extra: {list: '0.3 0.7 1.1 1.5'},
      automation: {duration: 6, lanes: {trans: lane(0, [[0, 0], [6, 2.5]]), atten: lane(.3), bias: lane(-.5, [[0, -.5], [3, .5]])}}},
    {name: 'stereo', wavs: ['stereo.wav'], params: {seed: 3}, extra: {list: '0.5 1 1.5 2'}, automation: {duration: 5}},
    {name: 'cuts exactly 16 ms apart', extra: {list: '0.3 0.316 1.1'}},
    {name: 'cuts too close (error)', extra: {list: '0.3 0.31 1.1'}},
    {name: 'no cuts (error)', extra: {list: ''}},
    {name: 'joins exceed elements (error)', params: {joins: 5}, extra: {list: '0.5 1'}},
    {name: 'duration below 1 s (error)', extra: {list: '0.5 1'}, automation: {duration: .5}}
  ]
};
