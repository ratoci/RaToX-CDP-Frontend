module.exports = {
  program: 'pitch', wav: 'vox01.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  prepareInputs: require('./spectral-pitch-fixtures').reference,
  list: [
    {name: 'Transpose up an octave', mode: 1, argv: ['octmove','1','/in.ana','/pitch.wav','/out.ana','2']},
    {name: 'Transpose down by three', mode: 2, parameters: {transposition: 3}},
    {name: 'Automate bass boost; quick search', mode: 3, parameters: {quick: true},
      automation: {bassboost: {curve: true, points: [[0, 1], [1, 3]]}},
      argv: ['octmove','3','/in.ana','/pitch.wav','/out.ana','-i','2','/bassboost.txt']}
  ]
};
