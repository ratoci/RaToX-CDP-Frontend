module.exports = {
  program: 'pitch', wav: 'vox01.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  list: [1,2,3,4,5].map(mode => ({name: 'Select partials, mode ' + mode, mode})).concat([
    {name: 'Automate clarity over a fixed linear pattern', mode: 4,
      automation: {clarity:{curve:true,points:[[0,0.5],[1,1]]}},
      argv:['pick','4','/in.ana','/out.ana','220','100','-c/clarity.txt']},
    {name: 'Native fundamental curve fault in linear mode', mode: 4,
      automation: {base:{curve:true,points:[[0,220],[1,390]]}}, renderError:'set fundamental and fr'},
    {name: 'Native frequency-step curve fault in displaced mode', mode: 5,
      automation: {displacement:{curve:true,points:[[0,-50],[1,80]]}}, renderError:'set fundamental and fr'}
  ])
};
