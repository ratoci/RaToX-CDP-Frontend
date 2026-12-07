module.exports = {
  program: 'blur', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  list: [{"name":"Render shuffle","argv":["shuffle","/in.ana","/out.ana","abc-acb","1"]}, {name: 'Repeated letters in the image', preset: {mapping: 'abc-abbac'}}]
};
