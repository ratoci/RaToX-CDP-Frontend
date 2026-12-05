module.exports = {
  program: 'hilite', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  list: [{"name":"Render pluck","argv":["pluck","/in.ana","/out.ana","1"]}, {name: 'Boost new components', automation: {gain: {value: 4}}}]
};
