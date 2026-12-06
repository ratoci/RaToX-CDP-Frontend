module.exports = {
  program: 'stretch', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, binaryModes: [1],
  list: [
    {name: 'Stretch by 2', mode: 1, argv: ['time', '1', '/in.ana', '/out.ana', '2']},
    {name: 'Stretch curve', mode: 1, automation: {timestretch: {curve: true, points: [[0, .5], [.45, 3]]}}},
    {name: 'Output length only', mode: 2, textStdout: true, argv: ['time', '2', '/in.ana', '2']}
  ]
};
