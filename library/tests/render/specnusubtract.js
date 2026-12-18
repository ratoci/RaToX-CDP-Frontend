module.exports = {
  program: 'specnu', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  prepareInputs: require('./spec-analysis-sources'),
  list: [
    {name: 'Process with a matched noise analysis', parameters: {persist: 20, noisgain: 1},
      argv: ['subtract', '/in.ana', '/in2.ana', '/out.ana', '20', '1']},
    {name: 'Require a noise analysis', additional: 0, problem: /Load source 2/},
    {name: 'Require matching FFT settings', fft: '-c256', problem: /matching sample rate, FFT size/},
    {name: 'Reject persistence longer than the source', noise: .1, parameters: {persist: 1000}, problem: /too short for the persist parameter/}
  ]
};
