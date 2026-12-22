// ITERFOF. Existing short mono cycle fixture. CDP seeds the scatter from the clock (ITERFOF-004), so only scenarios
// without random values are compared sample by sample.
module.exports = {
  program: 'iterfof', wav: 'cycle-100.wav', dataPanel: true,
  list: [
    {name: 'mode 1 interpolated semitones', mode: 1, duration: .3, parameters: {seed: 7},
      automation: {trans: {curve: true, points: [[0, 0], [.1, 4], [.3, -3]]}}},
    {name: 'mode 2 held semitones', mode: 2, duration: .3, parameters: {seed: 7},
      timeline: {rolls: {transStep: true}}, automation: {transStep: {curve: true, points: [[0, 0], [.1, 4], [.2, -3]]}}},
    {name: 'mode 3 fixed MIDI', mode: 3, duration: .3, parameters: {seed: 7}},
    {name: 'mode 3 interpolated MIDI line', mode: 3, duration: .3, parameters: {seed: 7},
      automation: {midi: {curve: true, points: [[0, 60], [.15, 67], [.3, 55]]}}},
    {name: 'mode 4 fixed flags', mode: 4, duration: .3, parameters: {trimslope: 2, portamento: 2},
      automation: {midiStep: {curve: true, points: [[0, 60], [.1, 64], [.2, 60]]}, trimby: {value: .001}, gainmin: {value: .5}, gainmax: {value: .5},
        upfade: {value: .02}, fade: {value: .03}, separation: {value: .1}, interval: {value: 1}}},
    {name: 'mode 4 MIDI line and random flags', random: true, randomLength: true, mode: 4, duration: .3, parameters: {seed: 7, trimslope: 2, portamento: 3},
      automation: {midiStep: {curve: true, points: [[0, 60], [.1, 64], [.2, 60]]}, prand: {value: .5}, ampcut: {value: .3},
        rand: {value: .2}, vibmin: {value: 3}, vibmax: {value: 6}, depmin: {value: .1}, depmax: {value: .5},
        gainmin: {value: .5}, upfade: {value: .05}, fade: {value: .05}, separation: {value: .1}, interval: {value: 1}}},
    {name: 'mono input required', mode: 1, wav: 'stereo.wav', problem: /requires a mono source/},
    {name: 'duration below source duration', mode: 1, duration: .0001, problem: /at least the source duration/},
    {name: 'fixed pitch with variable gain', mode: 4, duration: .3,
      automation: {gainmin: {curve: true, points: [[0, .5], [.2, 1]]}}, problem: /only one note is being generated/}
  ]
};
