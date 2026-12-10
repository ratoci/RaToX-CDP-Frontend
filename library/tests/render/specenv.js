module.exports = {
  program: 'specenv', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  prepareInputs: require('./formants-fixtures').analysisReference,
  list: [
    {name: 'Replace the envelope with channel windows', parameters: {windowsize: 5},
      argv: ['specenv', '/in.ana', '/in2.ana', '/out.ana', '5', '-b0']},
    {name: 'Impose the envelope with an octave window and keep its loudness', analysisSource: {format: 'pvx', flags: ['-c128']},
      parameters: {windowsize: 2, bal: 0.25, octaves: true, impose: true, keepLoudness: true},
      argv: ['specenv', '/in.pvx', '/in2.pvx', '/out.pvx', '2', '-b0.25', '-p', '-i', '-k']},
    {name: 'Require the second input', missing: true, problem: /Load source 2/},
    {name: 'Require the second input to cover the first', wav: 'mono-a.wav', reference: 'mono-b.wav', problem: /First file is longer than 2nd/},
    {name: 'Limit octave windows to four', parameters: {octaves: true, windowsize: 5}, problem: /max octaves-per-window is 4/},
    {name: 'Reject source-1-only balance', parameters: {bal: 1}, problem: /balance is set at 1/},
    {name: 'Reject source-2-only balance', parameters: {bal: -1}, problem: /balance is set at -1/}
  ]
};
