module.exports = {
  program: 'blur', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  list: [{"name":"Render blur","argv":["blur","/in.ana","/out.ana","16"]}, {name: 'Automate the frame span', automation: {blurring: {curve: true, points: [[0, 4], [.45, 12]]}}}]
};
