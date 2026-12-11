module.exports = {
  program: 'repitch', wav: 'vox01.wav', pitchSource: {}, binaryModes: [1, 2],
  list: [
    {name: 'Fixed rate and depth', mode: 1, argv: ['vibrato', '1', '/in.frq', '/out.frq', '8', '0.333333']},
    {name: 'Automate rate and depth in the transposition file', mode: 2,
      automation: {vibfreq: {curve: true, points: [[0, 0], [1, 10]]}, vibrange: {curve: true, points: [[0, 0.2], [1, 1.5]]}},
      argv: ['vibrato', '2', '/in.frq', '/out.trn', '/vibfreq.txt', '/vibrange.txt']}
  ]
};
