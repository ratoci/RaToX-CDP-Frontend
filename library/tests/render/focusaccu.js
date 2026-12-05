module.exports = {
  program: 'focus', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  list: [{"name":"Render accu","argv":["accu","/in.ana","/out.ana","-d1","-g0"]}, {name: 'Sustain with variable decay', automation: {decay: {curve: true, points: [[0, .2], [.45, .4]]}, glis: {value: .3}}}]
};
