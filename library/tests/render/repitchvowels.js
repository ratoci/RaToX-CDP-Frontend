module.exports = {
  program: 'repitch', wav: 'vox01.wav', pitchSource: {}, analysisResult: true,
  list: [
    {name: 'Three vowels', argv: ['vowels', '/in.frq', '/out.ana', '/vowels.txt', '0.25', '1', '0.75', '0.5', '0'], tables: {'/vowels.txt': '0 ee\n1 a\n2 o\n'}},
    {name: 'One vowel, given inline', preset: {vowels: 'or\n'}, parameters: {halfwidth: .5, curve: 2}, argv: ['vowels', '/in.frq', '/out.ana', 'or', '0.5', '2', '0.75', '0.5', '0']},
    {name: 'Fundamental weight curve', automation: {fweight: {curve: true, points: [[0, 0], [1, 1]]}}},
    {name: 'Unknown vowel refused', preset: {vowels: '0 ee\n1 zz\n'}, problem: '“zz” is not a vowel CDP knows.'}
  ]
};
