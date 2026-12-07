module.exports = {
  program: 'focus', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  list: [{"name":"Render hold","argv":["hold","/in.ana","/out.ana","/datafile.txt"]}, {name: 'Longer hold', preset: {datafile: '0.2 0.4\n'}}]
};
