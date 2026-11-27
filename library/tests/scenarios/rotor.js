// The single-file ROTOR has preset(), restore(), problem() and command(); the default harness path drives it.
// Curve lanes use the old snapshot format ({value, curve, points}); roll and pitch snap are per pitch lane there.
const {midiHz, pitchWindows} = require('../pitch-windows');
const notes = [[0, 48], [2, 55], [4, 62]];
module.exports = {
  wavs: ['mono-a.wav'],
  cases: [
    {name: 'mode 1 defaults, region table', params: {}, extra: {table: {use: true, start: 1000, length: 600, snap: false}}, automation: {duration: 6}},
    {name: 'mode 2, curves on pitch and step, stereo', mode: 2, params: {cnt: 9, stereo: true, dove: 1.5}, extra: {table: {use: true, start: 2000, length: 400, snap: false}},
      automation: {duration: 5, lanes: {pmin: {curve: true, points: [[0, 40], [5, 60]]}, step: {curve: true, points: [[0, .05], [2.5, .2], [5, .08]]}}}},
    {name: 'mode 3, rotation curves, envelope', mode: 3, params: {cnt: 5}, extra: {table: {use: true, start: 500, length: 800, snap: false}, envelope: [[0, 0], [.002, 1], [.08, 0]]},
      automation: {duration: 4, lanes: {prot: {curve: true, points: [[0, 8], [4, 32]]}, trot: {value: 6}}}},
    {name: 'mode 1, roll on maxp, gstp curve', params: {}, extra: {table: {use: true, start: 1500, length: 512, snap: false}},
      automation: {duration: 6, set: {roll: {pmin: false, pmax: true}}, lanes: {pmax: {curve: true, points: [[0, 70], [1.5, 75], [3.2, 66]]}, gstp: {curve: true, points: [[0, 1], [6, .4]]}}}},
    {name: 'mode 1, narrow pitch bounds follow three notes', params: {cnt: 6},
      extra: {table: {use: true, start: 0, length: 200, snap: false}},
      automation: {duration: 6, set: {roll: {pmin: true, pmax: true}}, lanes: {
        pmin: {curve: true, points: notes}, pmax: {curve: true, points: notes.map(([t, p]) => [t, p + .15])}, gstp: {value: .5}}},
      pitchWindows: pitchWindows(notes, 6, midiHz)},
    {name: 'whole file as table, phas 0.5', params: {phas: .5}, automation: {duration: 3}},
    {name: 'equal minp and maxp (error)', automation: {lanes: {pmin: {value: 60}, pmax: {value: 60}}}},
    {name: 'step 0 throughout (error)', automation: {lanes: {step: {value: 0}}}},
    {name: 'mode 2 hang where step is 0 (error)', mode: 2, automation: {duration: 4, lanes: {step: {curve: true, points: [[0, .1], [1, 0], [4, 0]]}}}},
    {name: 'dovetails too long for table (error)', params: {dove: 5}, extra: {table: {use: true, start: 0, length: 300, snap: false}}},
    {name: 'region outside the file (error)', extra: {table: {use: true, start: 10000000, length: 512, snap: false}}},
    {name: 'cnt out of range (error)', params: {cnt: 200}}
  ]
};
