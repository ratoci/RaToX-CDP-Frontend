module.exports = {
  program: 'stretch', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  list: [
    {name: 'Stretch above 440 Hz', mode: 1, argv: ['spectrum', '1', '/in.ana', '/out.ana', '440', '1.4', '1', '-d1']},
    {name: 'Stretch below 2000 Hz with half depth', mode: 2, parameters: {frq_divide: 2000, maxstretch: 0.8, exponent: 2},
      automation: {depth: {value: .5}}},
    {name: 'Depth curve', mode: 1, automation: {depth: {curve: true, points: [[0, 0], [.45, 1]]}}},
    {name: 'Ratio too large for the dividing frequency', mode: 2, parameters: {frq_divide: 200, maxstretch: 20}, problem: 'This transposition ratio does not fit the dividing frequency (CDP: “Maxstretch incompatible with frq_split”).'},
    {name: 'Ratio 1 is refused', mode: 1, parameters: {maxstretch: 1}, problem: 'A transposition ratio of 1 makes no change. CDP refuses it.'}
  ]
};
