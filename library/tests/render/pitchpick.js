module.exports = {
  program: 'pitch', wav: 'vox01.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  list: [1,2,3,4,5].map(mode => ({name: 'Select partials, mode ' + mode, mode})).concat({
    name: 'Move the linear pattern and clarity', mode: 4,
    automation: {base: {curve:true, points:[[0,220],[1,390]]}, step:{curve:true,points:[[0,50],[1,80]]},
      clarity:{curve:true,points:[[0,0.5],[1,1]]}},
    argv:['pick','4','/in.ana','/out.ana','/base.txt','/step.txt','-c/clarity.txt']
  })
};
