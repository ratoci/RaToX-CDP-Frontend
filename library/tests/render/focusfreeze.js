module.exports = {
  program: 'focus', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  list: Array.from({length: 3}, (_, i) => ({name: 'Freeze mode ' + (i + 1), mode: i + 1,
    argv: ['freeze', String(i + 1), '/in.ana', '/out.ana', '/datafile.txt']}))
};
