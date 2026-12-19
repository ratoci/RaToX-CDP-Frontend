module.exports = {
  program: 'specnu', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  list: [
    {name: 'Shuffle groups with a varying time span', parameters: {grouping: 2},
      automation: {timescale: {curve: true, points: [[0, .3], [1, .6]]}}},
    {name: 'Reject groups too large for the time span', parameters: {grouping: 30},
      automation: {timescale: {value: .02}}, problem: /Grouping too large/}
  ]
};
