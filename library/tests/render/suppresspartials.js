module.exports = {
  program: 'suppress', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  list: [{"name":"Render partials","argv":["partials","/in.ana","/out.ana","/timeslots.txt","0","22050","1"]}, {name: 'Two time spans', preset: {timeslots: '0.1 0.3\n0.4 0.65\n'}}]
};
