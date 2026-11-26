const lane = (value, points) => points ? {curve: true, value: points[0][1], points} : {curve: false, value};
module.exports = {
  wavs: ['mono-a.wav', 'mono-b.wav'],
  cases: [
    {name: 'mode 1 defaults', mode: 1},
    {name: 'mode 1 random permutation, line array', mode: 1, params: {order: 1, linear: true, chans: 4, streams: 5, seed: 12}},
    {name: 'mode 1 with replacement, empty steps', mode: 1, params: {order: 2, empty: true}, automation: {duration: 3, lanes: {deletion: lane(1, [[0, 0], [3, 2]]), step: lane(.15), rand: lane(.4)}}},
    {name: 'mode 2 sequence 1 2 1', mode: 2, extra: {list: '1 2 1'}},
    {name: 'mode 2 sequence, curves', mode: 2, extra: {list: '2 2 1'}, params: {chans: 6}, automation: {duration: 5, lanes: {step: lane(.3, [[0, .3], [5, .1]])}}},
    {name: 'mode 2 order choice ignored', mode: 2, params: {order: 2}, extra: {list: '1 2'}},
    {name: 'mode 2 slot out of range (error)', mode: 2, extra: {list: '1 3'}},
    {name: 'duration shorter than first source (error)', mode: 1, automation: {duration: 1}},
    {name: 'step below one frame (error)', mode: 1, automation: {lanes: {step: lane(0)}}},
    {name: 'streams out of range (error)', mode: 1, params: {streams: 70}}
  ]
};
