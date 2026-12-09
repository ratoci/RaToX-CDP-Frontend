module.exports = {
  program: 'spec', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  prepareInputs: require('./spec-analysis-sources'),
  list: [
    {name: 'Mode 1 removes channels to the end', mode: 1, parameters: {skiptime: .1},
      argv: ['clean', '1', '/in.ana', '/in2.ana', '/out.ana', '0.1', '-g2']},
    {name: 'Mode 2 removes channels where they are quiet', mode: 2,
      argv: ['clean', '2', '/in.ana', '/in2.ana', '/out.ana', '0', '-g2']},
    {name: 'Mode 3 uses a frequency cutoff', mode: 3, parameters: {freq: 1000, noisgain: 5},
      argv: ['clean', '3', '/in.ana', '/in2.ana', '/out.ana', '1000', '-g5']},
    {name: 'Mode 4 compares a third analysis and keeps PVOC-EX', mode: 4, additional: 2,
      analysisSource: {format: 'pvx', flags: ['-c128']},
      argv: ['clean', '4', '/in.pvx', '/in2.pvx', '/in3.pvx', '/out.pvx', '-g2']},
    {name: 'Require the good signal analysis in mode 4', mode: 4, problem: /Load source 3/},
    {name: 'Mode 4 reports an already clean comparison', mode: 4, additional: 2, noiseLevel: .1,
      renderError: 'Comparison file is already clean, relative to noisefile.'}
  ]
};
