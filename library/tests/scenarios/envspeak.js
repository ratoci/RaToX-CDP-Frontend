const lane = (value, points) => points ? {curve: true, value: points[0][1], points} : {curve: false, value};
module.exports = {
  wavs: ['mono-a.wav'],
  cases: [
    {name: 'mode 1 defaults', mode: 1},
    {name: 'mode 1 repet curve, rand', mode: 1, params: {wsize: 40, offset: 1}, automation: {lanes: {repet: lane(2, [[0, 2], [2, 5]]), rand: lane(.2)}}},
    {name: 'mode 2 forwards then backwards', mode: 2},
    {name: 'mode 3 attenuate', mode: 3, params: {attencnt: 2, dbatten: -20}},
    {name: 'mode 5 repet curve (ENVSPEAK-001 display)', mode: 5, automation: {lanes: {repet: lane(3, [[0, 2], [1, 4], [2, 3]])}}},
    {name: 'mode 7 div and which, -z', mode: 7, params: {z: true}, automation: {lanes: {div: lane(4), which: lane(2)}}},
    {name: 'mode 8 ratio curve', mode: 8, automation: {lanes: {repet: lane(3), ratio: lane(.7, [[0, .7], [2, .4]])}}},
    {name: 'mode 10 one file per syllable', mode: 10},
    {name: 'mode 11 shuffle with seed', mode: 11, params: {seed: 1}},
    {name: 'mode 12 reverse in groups', mode: 12, automation: {lanes: {nwise: lane(2)}}},
    {name: 'mode 13 cut list', mode: 13, extra: {markers: [.3, .7, 1.1, 1.5]}},
    {name: 'mode 20 cut list, ratio', mode: 20, extra: {markers: [.25, .6, 1, 1.4, 1.75]}, automation: {lanes: {repet: lane(2), ratio: lane(.6)}}},
    {name: 'mode 13 cuts too close (error)', mode: 13, extra: {markers: [.3, .31, 1.1, 1.5]}},
    {name: 'offset too large (error)', mode: 1, params: {offset: 50}},
    {name: 'mode 7 which > div (error)', mode: 7, automation: {lanes: {div: lane(2), which: lane(3)}}},
    {name: 'mode 25 remove gaps', mode: 25, wavs: ['gaps.wav'], extra: {silences: [.35, .75, 1.15, 1.55]}},
    {name: 'mode 25 point not on silence (error)', mode: 25, wavs: ['gaps.wav'], extra: {silences: [.1]}}
  ]
};
