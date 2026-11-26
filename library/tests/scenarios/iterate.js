const lane = (value, points) => points ? {curve: true, value: points[0][1], points} : {curve: false, value};
module.exports = {
  wavs: ['mono-a.wav'],
  cases: [
    {name: 'mode 1 defaults, seed 3', mode: 1, params: {seed: 3}},
    {name: 'mode 2 count 6, seed 2', mode: 2, params: {count: 6, seed: 2}},
    {name: 'mode 1 curves, gain', mode: 1, params: {seed: 5, gain: .6}, automation: {duration: 6, lanes: {spacing: lane(.5, [[0, .5], [6, .1]]), scatter: lane(.3), pitchScatter: lane(2), ampCut: lane(.2), fade: lane(.4)}}},
    {name: 'flat fade curve written as a number', mode: 1, params: {seed: 1}, automation: {lanes: {fade: lane(.3, [[0, .3], [2, .3]])}}},
    {name: 'MCHITER 6 channels', mode: 1, params: {multi: true, channels: 6, seed: 4}},
    {name: 'MCHITER mode 2', mode: 2, params: {multi: true, channels: 4, count: 5, seed: 8}},
    {name: 'MCHITER stereo source (error)', mode: 1, wavs: ['stereo.wav'], params: {multi: true}},
    {name: 'stereo mode 1', mode: 1, wavs: ['stereo.wav'], params: {seed: 6}},
    {name: 'duration below source (error)', mode: 1, automation: {duration: 1}},
    {name: 'delay below one frame (error)', mode: 1, automation: {lanes: {spacing: lane(.000002)}}}
  ]
};
