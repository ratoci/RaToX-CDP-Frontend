module.exports = {
  program: 'envel', wav: 'stereo.wav', dataPanel: true,
  list: [
    {name: 'linear rise and fall at off-centre peak', parameters: {peak: 1.1, type: 0},
      argv: ['swell', '/in.wav', '-f/out.wav', '1.1', '0']},
    {name: 'default exponential', argv: ['swell', '/in.wav', '-f/out.wav', '1.25', '1']}
  ]
};
