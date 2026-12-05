module.exports = {
  program: 'blur', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  list: [{"name":"Render drunk","argv":["drunk","/in.ana","/out.ana","32","0","2"]}, {name: 'Walk without repeats', parameters: {range: 8, starttime: .2, duration: .3, norepeats: true}}]
};
