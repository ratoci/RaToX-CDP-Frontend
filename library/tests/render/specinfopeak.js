module.exports = {
  program: 'specinfo', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, 
  list: [{name: 'Peak energy report', parameters: {timewindow: .05, hearing: true},
    argv: ['peak', '/in.ana', '/out.txt', '-c10', '-t0.05', '-f6', '-h']}]
};
