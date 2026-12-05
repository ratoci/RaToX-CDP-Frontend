module.exports = {
  program: 'peak', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, 
  list: Array.from({length: 4}, (_, i) => ({name: 'Extract mode ' + (i + 1), mode: i + 1,
    parameters: {lo: 400, hi: 5000, midi: i > 0, varibank: i > 0}}))
};
