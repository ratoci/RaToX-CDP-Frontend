const {midiHz, pitchWindows} = require('../pitch-windows');
const notes = [[0, 55], [.8, 62], [1.7, 67]];
const lane = (value, points) => points ? {curve: true, value: points[0][1], points} : {curve: false, value};
module.exports = {
  wavs: ["mono-a.wav", "mono-b.wav"],
  cases: [
    {name: 'mode 1 defaults', mode: 1},
    {name: 'mode 2 defaults', mode: 2},
    {name: 'mode 3 defaults (spacedata 0)', mode: 3},
    {name: 'mode 1 pitch curve, flags, seed 7', mode: 1, params: {seed: 7, minrise: .01, maxrise: .05},
      automation: {duration: 3, lanes: {pitch: lane(60, [[0, 48], [1.5, 72], [3, 60]]), speed: lane(.2), pscat: lane(.5), bend: lane(2), octav: lane(3)}}},
    {name: 'mode 1 monophonic roll', mode: 1, params: {seed: 3},
      automation: {duration: 2.5, pitchRoll: true, lanes: {pitch: lane(60, notes)}},
      pitchWindows: pitchWindows(notes, 2.5, midiHz)},
    {name: 'mode 2 sustain and decay, exponents', mode: 2, params: {minsus: .02, maxsus: .08, mindecay: .1, maxdecay: .4, seed: 11},
      automation: {lanes: {expr: lane(2), expd: lane(.5), scatter: lane(.3)}}},
    {name: 'mode 3 fixed speaker set, sustain curves, width', mode: 3, params: {seed: 5},
      extra: {space: 'fixed', route: [{t: 0, ch: [1, 3, 5]}]},
      automation: {duration: 3, lanes: {minsus: lane(0, [[0, 0], [3, .1]]), maxsus: lane(.2)}}},
    {name: 'mode 3 timed speaker sets', mode: 3, params: {seed: 9, independent: true},
      extra: {space: 'timed', route: [{t: 0, ch: [1, 2]}, {t: 1, ch: [4]}, {t: 2.5, ch: [6, 7, 8]}]}},
    {name: 'mode 3 timed sets not increasing (error)', mode: 3, extra: {space: 'timed', route: [{t: 0, ch: [1]}, {t: 0, ch: [2]}]}},
    {name: 'mode 1 rise out of range (error)', mode: 1, params: {minrise: .5}}
  ]
};
