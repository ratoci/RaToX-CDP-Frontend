module.exports = {
  program: 'repitch', wav: 'vox01.wav', pitchSource: {}, binaryModes: [1, 2],
  list: [
    {name: 'Smooth over 100 ms', mode: 1, argv: ['smooth', '1', '/in.frq', '/out.frq', '100']},
    {name: 'Transposition file out, hold end', mode: 2, parameters: {timeframe: 250, hold: true}},
    {name: 'Peaks around a mean pitch', mode: 1, parameters: {peak: true, meanpch: 57}},
    {name: 'Time frame curve', mode: 1, automation: {timeframe: {curve: true, points: [[0, 50], [1, 400]]}}, renderError: 'CDP cannot use a time frame curve'}
  ]
};
