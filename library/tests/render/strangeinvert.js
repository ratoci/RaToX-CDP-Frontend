module.exports = {
  program: 'strange', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  list: [
    {name: 'Mode 1, invert the spectral envelope', mode: 1, argv: ['invert', '1', '/in.ana', '/out.ana']},
    {name: 'Mode 2, follow the source envelope in PVOC-EX', mode: 2, analysisSource: {format: 'pvx', flags: ['-c128']},
      argv: ['invert', '2', '/in.pvx', '/out.pvx']}
  ]
};
