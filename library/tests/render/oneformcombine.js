module.exports = {
  program: 'oneform', wav: 'vox01.wav', analysisSource: {flags: ['-c128']}, pitchSource: {}, analysisResult: true,
  prepareInputs: require('./oneform-fixtures').reference,
  list: [
    {name: 'Combine compatible pitch and one formant frame', argv: ['combine','/in.frq','/in2.for','/out.ana']},
    {name: 'Missing formant frame', missing: true, problem: /Load a single-frame/},
    {name: 'Incompatible pitch and formant FFT grids', different: true, problem: /incompatible original channels count/}
  ]
};
