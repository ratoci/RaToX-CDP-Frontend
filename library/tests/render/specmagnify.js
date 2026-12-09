module.exports = {
  program: 'spec', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  list: [
    {name: 'Repeat a frame', parameters: {time: .4, dur: .9}, argv: ['magnify', '/in.ana', '/out.ana', '0.4', '0.9']},
    {name: 'Repeat a PVOC-EX frame', analysisSource: {format: 'pvx', flags: ['-c128']},
      parameters: {time: .5, dur: .2}, argv: ['magnify', '/in.pvx', '/out.pvx', '0.5', '0.2']}
  ]
};
