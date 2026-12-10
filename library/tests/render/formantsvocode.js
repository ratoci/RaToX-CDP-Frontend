module.exports = {
  program: 'formants', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  prepareInputs: require('./formants-fixtures').analysisReference,
  list: [
    {name: 'Apply the second envelope to the first analysis', parameters: {quick: true, lof: 100, hif: 3500},
      argv: ['vocode', '/in.ana', '/in2.ana', '/out.ana', '-f4', '-i', '-l100', '-h3500', '-g1']},
    {name: 'Use pitchwise extraction and preserve PVOC-EX', analysisSource: {format: 'pvx', flags: ['-c128']},
      parameters: {spacing: 1, bands: 4}, argv: ['vocode', '/in.pvx', '/in2.pvx', '/out.pvx', '-p4', '-l5', '-h22050', '-g1']},
    {name: 'Require two analysis files', missing: true, problem: /Load source 2/}
  ]
};
