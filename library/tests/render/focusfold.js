module.exports = {
  program: 'focus', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  list: [{"name":"Render fold","argv":["fold","/in.ana","/out.ana","220","880"]}, {name: 'Fuller fold', parameters: {fuller: true}}]
};
