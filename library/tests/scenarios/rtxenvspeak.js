// RTX EnvSpeak: modes 5, 6, 8, 9 and their cut-list versions. The job (runs, syllable map, coded input, cuts) is
// compared as well as the plain CDP command, then both pages render.
const lane = (value, points) => points ? {curve: true, value: points[0][1], points} : {curve: false, value};
module.exports = {
  wavs: ['mono-a.wav'],
  job: {old: 'const j = rtxJob(); return {...j, commandText: rtxCommandText(j)};'},
  cases: [
    {name: 'mode 6 defaults', mode: 6},
    {name: 'mode 5 repet curve', mode: 5, automation: {lanes: {repet: lane(3, [[0, 2], [1, 4], [2, 3]])}}},
    {name: 'mode 6 repet curve and rand, offset 1', mode: 6, params: {offset: 1}, automation: {lanes: {repet: lane(2, [[0, 2], [2, 5]]), rand: lane(.2)}}},
    {name: 'mode 8 ratio curve', mode: 8, automation: {lanes: {repet: lane(3), ratio: lane(.7, [[0, .7], [2, .4]])}}},
    {name: 'mode 9 constant values', mode: 9, automation: {lanes: {repet: lane(3), ratio: lane(.6)}}},
    {name: 'mode 17 cut list, repet curve', mode: 17, extra: {markers: [.3, .7, 1.1, 1.5]}, automation: {lanes: {repet: lane(2, [[0, 2], [2, 4]])}}},
    {name: 'mode 20 cut list, ratio', mode: 20, extra: {markers: [.25, .6, 1, 1.4, 1.75]}, automation: {lanes: {repet: lane(2), ratio: lane(.6, [[0, .6], [2, .3]])}}},
    {name: 'mode 21 cuts too close (error)', mode: 21, extra: {markers: [.3, .31, 1.1, 1.5]}},
    {name: 'offset too large (error)', mode: 6, params: {offset: 50}}
  ]
};
