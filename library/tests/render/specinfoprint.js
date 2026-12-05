module.exports = {
  program: 'specinfo', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, 
  list: [{name: 'Print two frames', parameters: {windowcnt: 2}, argv: ['print', '/in.ana', '/out.txt', '0', '-w2']}]
};
