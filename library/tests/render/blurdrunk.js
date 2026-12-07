module.exports = {
  program: 'blur', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, analysisResult: true, random: true,
  list: [
    {name: 'Render drunk', argv: ['drunk', '/in.ana', '/out.ana', '32', '0', '2']},
    {name: 'Walk without repeats', parameters: {range: 8, starttime: .2, duration: .3, norepeats: true}},
    {name: 'Preserve PVOC-EX for a short walk', analysisSource: {format: 'pvx', flags: ['-c1024']},
      parameters: {range: 1, starttime: .25, duration: .1, norepeats: true},
      argv: ['drunk', '/in.pvx', '/out.pvx', '1', '0.25', '0.1', '-z']}
  ]
};
