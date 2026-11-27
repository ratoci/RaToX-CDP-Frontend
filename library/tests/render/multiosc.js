const {pitchWindows} = require('../pitch-windows');
const notes = [[0, 220], [.2, 294], [.4, 392]];

module.exports = {
  program: 'multiosc', generator: true,
  list: [
    {name: 'two oscillators', duration: .15, argv: ['multiosc', '1', '/out.wav', '0.15', '220', '4', '0.35', '44100', '5']},
    {name: 'three oscillators with depth curve', mode: 2, duration: .15,
      automation: {amp3: {curve: true, points: [[0, .15], [.15, .4]]}},
      argv: ['multiosc', '2', '/out.wav', '0.15', '220', '4', '0.35', '6', '/amp3.txt', '44100', '5']},
    {name: 'four oscillators at 48 kHz', mode: 3, duration: .2, parameters: {sr: 48000}},
    {name: 'main oscillator follows three held frequencies', duration: .6, timeline: {pitchRoll: true},
      automation: {frq1: {curve: true, points: notes}, amp2: {value: 0}}, pitchWindows: pitchWindows(notes, .6)}
  ]
};
