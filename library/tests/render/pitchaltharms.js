module.exports = {
  program: 'pitch', wav: 'vox01.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  prepareInputs: require('./spectral-pitch-fixtures').reference,
  list: [
    {name: 'Remove odd harmonics', mode: 1, argv: ['altharms','1','/in.ana','/pitch.wav','/out.ana']},
    {name: 'Remove even harmonics, alternative reconstruction', mode: 2, parameters: {alt: true}},
    {name: 'Require native pitch data', mode: 1, missing: true, problem: /Load binary pitch data/}
  ]
};
