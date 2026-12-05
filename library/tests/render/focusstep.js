module.exports = {
  program: 'focus', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  list: [{"name":"Render step","argv":["step","/in.ana","/out.ana","0.25"]}, {name: 'Short regular freezes', parameters: {timestep: .015}}]
};
