module.exports = {
  program: 'hilite', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  list: Array.from({length: 12}, (_, i) => ({name: 'Spectral filter mode ' + (i + 1), mode: i + 1}))
};
