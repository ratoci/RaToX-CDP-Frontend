module.exports = {
  program: 'specinfo', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, binaryResult: true,
  list: [{name: 'Level data for an analysis file', argv: ['level', '/in.ana', '/out.wav']},
    {name: 'Level data for PVOC-EX', analysisSource: {format: 'pvx', flags: ['-c128']}, argv: ['level', '/in.pvx', '/out.wav']}]
};
