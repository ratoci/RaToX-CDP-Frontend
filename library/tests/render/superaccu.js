module.exports = {
  program: 'superaccu', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  list: Array.from({length: 4}, (_, i) => ({name: 'Sustain mode ' + (i + 1), mode: i + 1,
    argv: ['superaccu', String(i + 1), '/in.ana', '/out.ana', ...(i >= 2 ? ['/tuning.txt'] : []), '-d0.01', '-g0']}))
};
