module.exports = {
  program: 'formants', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  prepareInputs: require('./formants-fixtures').formantReference,
  list: [
    {name: 'Mode 1, replace with binary formants', mode: 1, parameters: {quick: true, lof: 100, hif: 5000, gain: 0.75},
      argv: ['put', '1', '/in.ana', '/in2.for', '/out.ana', '-i', '-l100', '-h5000', '-g0.75']},
    {name: 'Mode 2, impose binary formants on PVOC-EX', mode: 2, analysisSource: {format: 'pvx', flags: ['-c128']},
      argv: ['put', '2', '/in.pvx', '/in2.for', '/out.pvx', '-l5', '-h22050', '-g1']},
    {name: 'Require the formant reference', missing: true, problem: /Load a binary formant file from FORMANTS GET/},
    {name: 'Reject reversed cutoff frequencies', parameters: {lof: 5000, hif: 200}, problem: /Frequency limits incompatible/},
    {name: 'Reject the wrong analysis frame rate', referenceFlags: ['-c256'], problem: /Incompatible analysis-sample-rate/},
    {name: 'Reject the wrong original sample rate', property: ['original sample rate', '80BB0000'], problem: /Incompatible original-sample-rate/},
    {name: 'Reject the wrong analysis window length', property: ['analwinlen', '00010000'], problem: /Incompatible analysis-window-length/}
  ]
};
