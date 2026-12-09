module.exports = {
  program: 'spec', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  list: [
    {name: 'Zero gain is accepted', automation: {gain: {value: 0}}, argv: ['gain', '/in.ana', '/out.ana', '0']},
    {name: 'Use a gain curve with PVOC-EX', analysisSource: {format: 'pvx', flags: ['-c128']},
      automation: {gain: {curve: true, points: [[0, 1], [.5, .25], [1, 2]]}},
      argv: ['gain', '/in.pvx', '/out.pvx', '/gain.txt']}
  ]
};
