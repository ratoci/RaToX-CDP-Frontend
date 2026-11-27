const {pitchWindows} = require('../pitch-windows');
const notes = [[0, 220], [.25, 294], [.5, 392]];

module.exports = {
  program: 'synspline', generator: true,
  list: [
    {name: 'spline waves, fixed point count', duration: .15, argv: ['synspline', '/out.wav', '44100', '0.15', '220', '4', '3', '1']},
    {name: 'point-count curve and normalisation', duration: .2, parameters: {normalise: true},
      automation: {splinecnt: {curve: true, points: [[0, 4], [.2, 6]]}},
      argv: ['synspline', '/out.wav', '44100', '0.2', '220', '/splinecnt.txt', '3', '1', '-n']},
    {name: 'three held frequencies at 16 kHz without a source WAV', duration: .75, parameters: {sr: 16000},
      timeline: {pitchRoll: true}, automation: {frq: {curve: true, points: notes}},
      argv: ['synspline', '/out.wav', '16000', '0.75', '/frq.txt', '4', '3', '1'],
      pitchWindows: pitchWindows(notes, .75)},
    {name: 'maximum of three native options', duration: .2,
      automation: {maxPoints: {value: 6}, maxInterp: {value: 6}, drift: {value: .2}, vel: {value: 100}},
      problem: 'CDP fault SYNSPLINE-001: the engine accepts at most three optional arguments.'}
  ]
};
