module.exports = {
  program: 'blur', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  list: [{name: 'Keep channel-wide blocks'}, {name: 'Use variable block count without normalisation', parameters: {vary: true, raw: true}}]
};
