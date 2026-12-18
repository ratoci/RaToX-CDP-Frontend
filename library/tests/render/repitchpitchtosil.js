module.exports = {
  program: 'repitch', wav: 'vox01.wav', pitchSource: {}, binaryResult: true,
  list: [{name: 'Process the native pitch track', argv: ['pitchtosil', '/in.frq', '/out.frq']}]
};
