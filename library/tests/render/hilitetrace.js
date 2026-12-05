module.exports = {
  program: 'hilite', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  list: Array.from({length: 4}, (_, i) => ({name: 'Trace mode ' + (i + 1), mode: i + 1, parameters: {outside: i > 0}}))
};
