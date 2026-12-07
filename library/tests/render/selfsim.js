module.exports = {
  program: 'selfsim', wav: 'mono-a.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  list: [{"name":"Render selfsim","argv":["selfsim","/in.ana","/out.ana","1"]}]
};
