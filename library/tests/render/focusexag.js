module.exports = {
  program: 'focus', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  list: [{"name":"Render exag","argv":["exag","/in.ana","/out.ana","2"]}, {name: 'Use a factor below one', automation: {exaggeration: {value: .8}}}]
};
