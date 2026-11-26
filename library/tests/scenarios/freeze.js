const lane = (value, points) => points ? {curve: true, value: points[0][1], points} : {curve: false, value};
module.exports = {
  wavs: ['mono-a.wav'],
  cases: [
    {name: 'mode 1 defaults, seed 3', mode: 1, params: {seed: 3}},
    {name: 'mode 2 defaults, seed 5', mode: 2, params: {seed: 5}},
    {name: 'mode 1 curves', mode: 1, params: {seed: 7},
      automation: {duration: 6, lanes: {spacing: lane(.05, [[0, .05], [3, .2], [6, .1]]), rand: lane(.3), pshift: lane(2, [[0, 0], [6, 4]]), ampcut: lane(.2)}}},
    {name: 'mode 2 count 9, gain 2', mode: 2, params: {seed: 2, count: 9, gain: 2, start: .3, end: .9}},
    {name: 'stereo mode 1', mode: 1, wavs: ['stereo.wav'], params: {seed: 9}},
    {name: 'interval too short (error)', mode: 1, params: {start: .5, end: .505}},
    {name: 'target below source (error)', mode: 1, automation: {duration: .5}},
    {name: 'delay too short at start (error)', mode: 1, automation: {lanes: {spacing: lane(.001)}}}
  ]
};
