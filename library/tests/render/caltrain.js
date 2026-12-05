module.exports = {
  program: 'caltrain', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  list: [{"name":"Render caltrain","argv":["caltrain","/in.ana","/out.ana","1","440","-l0"]}, {name: 'Blur with a bass cut', parameters: {blurfact: .05, blurabov: 1200, locut: 150}}]
};
