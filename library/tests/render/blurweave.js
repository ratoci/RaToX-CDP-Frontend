module.exports = {
  program: 'blur', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  list: [{"name":"Render weave","argv":["weave","/in.ana","/out.ana","/weavfile.txt"]}, {name: 'Reject a step before the start', preset: {weavfile: '-1 2\n'}, problem: /before its start/}]
};
