module.exports = {
  program: 'pitch', wav: 'vox01.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  list: [
    {name: 'Transpose with the semitone list', preset: {transpose_file: '-12\n4.5\n7\n'},
      tables: {'/transpose_file.txt': '-12\n4.5\n7\n'}},
    {name: 'Automate the low cutoff', parameters: {fuller: true},
      automation: {bot: {curve: true, points: [[0, 50], [1, 300]]}}},
    {name: 'Semitone file outside CDP range', preset: {transpose_file: '100\n'}, problem: /transposition out of range/}
  ]
};
