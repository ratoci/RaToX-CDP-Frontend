module.exports = {
  program: 'specnu', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  list: [{name: 'Move the squeeze centre and amount',
    automation: {centrefrq: {curve: true, points: [[0, 440], [1, 2000]]}, squeeze: {curve: true, points: [[0, .5], [1, .8]]}}}]
};
