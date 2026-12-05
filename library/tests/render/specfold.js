module.exports = {
  program: 'specfold', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  list: Array.from({length: 3}, (_, i) => ({name: 'Fold mode ' + (i + 1), mode: i + 1, parameters: {amps: i === 1}}))
};
