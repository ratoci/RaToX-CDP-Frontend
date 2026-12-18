module.exports = {
  program: 'fractal', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, analysisResult: true, dataPanel: true,
  list: [{name: 'Fractal spectrum with a changing interval warp', parameters: {transpose: true},
    automation: {maxfrac: {value: 2}, warp: {curve: true, points: [[0, 0], [1, 1]]}}}]
};
