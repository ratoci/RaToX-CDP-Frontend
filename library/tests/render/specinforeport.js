module.exports = {
  program: 'specinfo', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, 
  list: Array.from({length: 4}, (_, i) => ({name: 'Report mode ' + (i + 1), mode: i + 1, parameters: {pks: 4, spacing: i % 2, quick: i % 2 === 1},
    argv: ['report', String(i + 1), '/in.ana', '/out.txt', ...(i % 2 ? ['-p4', '-i'] : ['-f4']), '4', '-b5', '-t22050', '-s9']}))
};
