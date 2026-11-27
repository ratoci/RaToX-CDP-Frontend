module.exports = {
  program: 'ts', generator: true,
  list: [{name: 'sine trace with ratio', argv: ['trace', '/series.txt', '/out.wav', '0', '1000', '440', '12', '-d0']},
    {name: 'partial spectrum and time-stretch in octaves', duration: 1, parameters: {automateStretch: true},
      preset: {harmonics: '1 1\n2 .4\n'}, automation: {stretchCurve: {curve: true, points: [[0, 8], [1, 10]]}},
      argv: ['trace', '/series.txt', '/out.wav', '/harmonics.txt', '/stretchCurve.txt', '440', '12', '-d0'],
      tables: {'/stretchCurve.txt': '0 8\n1 10\n'}}]
};
