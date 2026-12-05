module.exports = {
  program: 'glisten', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  list: [{"name":"Render glisten","argv":["glisten","/in.ana","/out.ana","2","8","-p0","-d0","-v0"]}, {name: 'Randomise pitch, duration and partition sizes', automation: {pitchshift: {value: 2}, durrand: {value: .3}, divrand: {value: .4}}}]
};
