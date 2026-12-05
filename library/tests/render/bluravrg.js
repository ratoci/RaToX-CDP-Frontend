module.exports = {
  program: 'blur', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  list: [{"name":"Render avrg","argv":["avrg","/in.ana","/out.ana","13"]}, {name: 'Odd effective width from an even input', automation: {N: {value: 4}}}]
};
