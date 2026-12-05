module.exports = {
  program: 'hilite', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  list: Array.from({length: 8}, (_, i) => ({name: 'Arpeggiate mode ' + (i + 1), mode: i + 1}))
};
