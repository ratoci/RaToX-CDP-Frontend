module.exports = {
  program: 'topantail2', wav: 'gaps.wav', dataPanel: true,
  list: [{name: 'independent gates, splice and start backtrack', parameters: {start: .05, end: .04, backtrack: 10},
    argv: ['topantail', '/in.wav', '-f/out.wav', '0.05', '0.04', '-s15', '-b10']}]
};
