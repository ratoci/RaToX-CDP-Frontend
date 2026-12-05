module.exports = {
  program: 'blur', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  list: [{"name":"Render spread","argv":["spread","/in.ana","/out.ana","-f4","-s1"]}, {name: 'Pitchwise envelope with quick search', parameters: {spacing: 1, quick: true}}]
};
