module.exports = {
  program: 'hilite', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  list: [{"name":"Render bltr","argv":["bltr","/in.ana","/out.ana","16","16"]}, {name: 'Change the retained count over time', automation: {tracing: {curve: true, points: [[0, 8], [.5, 16]]}}}]
};
