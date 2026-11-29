module.exports = {
  program: 'flatten', wav: 'gaps.wav', dataPanel: true,
  list: [{name: 'equalise peaks with a finite shoulder', parameters: {size: .4, shoulder: 35, tail: .2},
    argv: ['flatten', '/in.wav', '-f/out.wav', '0.4', '35', '-t0.2']}]
};
