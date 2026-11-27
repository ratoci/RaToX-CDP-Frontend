const {midiHz, pitchWindows} = require('../pitch-windows');
const notes = [[0, 48], [.3, 54], [.6, 59]];

module.exports = {
  program: 'impulse', generator: true,
  list: [
    {name: 'mono impulse train', duration: .15, argv: ['impulse', '/out.wav', '0.15', '48', '0', '5', '4', '0.7', '-g0', '-s44100', '-c1']},
    {name: 'stereo impulse train with MIDI and integer breakpoint data', duration: .15, parameters: {chans: 2, sr: 48000},
      automation: {pitch: {curve: true, points: [[0, 48], [.15, 62]]}, pkcnt: {curve: true, points: [[0, 4], [.15, 7]]}},
      tables: {'/pitch.txt': '0 48\n0.15 62\n', '/pkcnt.txt': '0 4\n0.15 7\n'}},
    {name: 'impulse repetition rate follows three held notes', duration: .9, timeline: {pitchRoll: true},
      automation: {pitch: {curve: true, points: notes}}, pitchWindows: pitchWindows(notes, .9, midiHz)},
    {name: 'unsafe high MIDI pitch', automation: {pitch: {value: 1000}},
      problem: 'CDP fault IMPULSE-001: use a pitch below one quarter of the sample rate so each impulse has enough samples.'}
  ]
};
