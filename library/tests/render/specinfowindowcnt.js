module.exports = {
  program: 'specinfo', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, textStdout: true,
  list: [{name: 'Count CDP frames', argv: ['windowcnt', '/in.ana']},
    {name: 'Count PVOC-EX frames', analysisSource: {format: 'pvx', flags: ['-c128']}, argv: ['windowcnt', '/in.pvx']}]
};
