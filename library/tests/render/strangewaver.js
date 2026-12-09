module.exports = {
  program: 'strange', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, analysisResult: true,
  list: [
    {name: 'Mode 1, vary oscillation rate and stretch', mode: 1,
      parameters: {botfrq: 220}, automation: {
        vibfrq: {curve: true, points: [[0, 2], [1, 6]]}, stretch: {curve: true, points: [[0, 2], [1, 3]]}
      }, argv: ['waver', '1', '/in.ana', '/out.ana', '/vibfrq.txt', '/stretch.txt', '220']},
    {name: 'Mode 2, shape the spectral stretch in PVOC-EX', mode: 2, analysisSource: {format: 'pvx', flags: ['-c128']},
      parameters: {botfrq: 330, expon: 2}, automation: {vibfrq: {value: 2}, stretch: {value: 2}},
      argv: ['waver', '2', '/in.pvx', '/out.pvx', '2', '2', '330', '2']},
    {name: 'Retain the native Nyquist cutoff behaviour (STRANGE-004)', mode: 2, parameters: {botfrq: 22050, expon: 2},
      automation: {vibfrq: {value: 2}, stretch: {value: 2}}, argv: ['waver', '2', '/in.ana', '/out.ana', '2', '2', '22050', '2']}
  ]
};
