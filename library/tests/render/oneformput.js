module.exports = {
  program: 'oneform', wav: 'vox01.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  prepareInputs: require('./oneform-fixtures').reference,
  list: [
    {name: 'Impose a fixed envelope', mode: 1,
      argv: ['put','1','/in.ana','/in2.for','/out.ana','-l10','-h22050','-g1']},
    {name: 'Replace a PVOC-EX envelope, with quick search', mode: 2, pvx: true,
      analysisSource: {flags: ['-c128'], format: 'pvx'}, parameters: {quick: true, lolim: 200, hilim: 9000}},
    {name: 'Needs a native single-frame envelope', mode: 1, missing: true, problem: /Load a single-frame/},
    {name: 'Analysis and envelope grids must agree', mode: 1, different: true, problem: /incompatible original channels count/}
  ]
};
