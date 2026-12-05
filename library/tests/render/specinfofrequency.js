module.exports = {
  program: 'specinfo', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, textStdout: true,
  list: [{name: 'Read channel 2', argv: ['frequency', '/in.ana', '2']},
    {name: 'Reject an out-of-range channel', parameters: {analysis_channel_number: 65}, problem: /between 0 and 64/}]
};
