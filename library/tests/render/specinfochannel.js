module.exports = {
  program: 'specinfo', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, textStdout: true,
  list: [{name: 'Find the channel near 440 Hz', argv: ['channel', '/in.ana', '440']},
    {name: 'Nyquist is the last analysis channel', parameters: {frq: 22050}, argv: ['channel', '/in.ana', '22050']}]
};
