module.exports = {
  program: 'repitch', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, binaryResult: true,
  list: [{name: 'Window-aligned loudness envelope', argv: ['analenv', '/in.ana', '/out.evl']}]
};
