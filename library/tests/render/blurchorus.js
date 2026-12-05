module.exports = {
  program: 'blur', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  list: Array.from({length: 7}, (_, i) => ({name: 'Chorus mode ' + (i + 1), mode: i + 1}))
};
