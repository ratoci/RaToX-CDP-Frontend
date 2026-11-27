module.exports = {
  program: 'synspline', generator: true,
  list: [
    {name: 'spline waves, fixed point count', duration: .15, argv: ['synspline', '/out.wav', '44100', '0.15', '220', '4', '3', '1']},
    {name: 'point-count curve and normalisation', duration: .2, parameters: {normalise: true},
      automation: {splinecnt: {curve: true, points: [[0, 4], [.2, 6]]}},
      argv: ['synspline', '/out.wav', '44100', '0.2', '220', '/splinecnt.txt', '3', '1', '-n']},
    {name: 'maximum of three native options', duration: .2,
      automation: {maxPoints: {value: 6}, maxInterp: {value: 6}, drift: {value: .2}, vel: {value: 100}},
      problem: 'CDP fault SYNSPLINE-001: the engine accepts at most three optional arguments.'}
  ]
};
