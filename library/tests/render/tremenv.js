module.exports = {
  program: 'tremenv', wav: 'gaps.wav', dataPanel: true,
  list: [{name: 'narrow pulse on an extracted envelope', parameters: {rate: 9, depth: .8, window: 10, fineness: 2.5},
    argv: ['tremenv', '/in.wav', '-f/out.wav', '9', '0.8', '10', '2.5']}]
};
