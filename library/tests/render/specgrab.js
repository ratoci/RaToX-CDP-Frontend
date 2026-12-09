module.exports = {
  program: 'spec', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  list: [
    {name: 'Grab one frame', parameters: {time: .4}, argv: ['grab', '/in.ana', '/out.ana', '0.4']},
    {name: 'Grab the last PVOC-EX frame', analysisSource: {format: 'pvx', flags: ['-c128']},
      parameters: {time: 2}, argv: ['grab', '/in.pvx', '/out.pvx', '2']}
  ]
};
