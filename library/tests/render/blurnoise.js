module.exports = {
  program: 'blur', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  list: [{"name":"Render noise","argv":["noise","/in.ana","/out.ana","0.5"]}, {name: 'No added noise', automation: {noise: {value: 0}}}]
};
