module.exports = {
  program: 'spec', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  list: [
    {name: 'Use a fixed threshold', automation: {threshold: {value: .02}}, argv: ['gate', '/in.ana', '/out.ana', '0.02']},
    {name: 'Use a threshold curve with PVOC-EX', analysisSource: {format: 'pvx', flags: ['-c128']},
      automation: {threshold: {curve: true, points: [[0, .01], [.8, .2]]}},
      argv: ['gate', '/in.pvx', '/out.pvx', '/threshold.txt']}
  ]
};
