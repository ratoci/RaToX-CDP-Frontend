module.exports = {
  program: 'focus', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  list: [
    {name: 'Focus frequencywise peaks', argv: ['focus', '/in.ana', '/out.ana', '-f4', '16', '0.333333', '-b5', '-t22050']},
    {name: 'Focus stable pitchwise peaks', parameters: {spacing: 1, pk: 4, quick: true, val: 9},
      argv: ['focus', '/in.ana', '/out.ana', '-p4', '-i', '4', '0.333333', '-b5', '-t22050', '-s9']}
  ]
};
