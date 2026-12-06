module.exports = {
  program: 'spectstr', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  list: [
    {name: 'Stretch by 2', argv: ['stretch', '/in.ana', '/out.ana', '2', '0.75', '0.5']},
    {name: 'Stretch curve, all channels discohered', parameters: {dratio: 1, drand: 1}, automation: {timestretch: {curve: true, points: [[0, 1], [.45, 4]]}}}
  ]
};
