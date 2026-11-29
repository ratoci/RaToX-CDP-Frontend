module.exports = {
  program: 'envel', wav: 'gaps.wav', dataPanel: true,
  list: [
    {name: 'gate finds the first attack', mode: 1, parameters: {gate: .12, gain: 2, onset: 30, decay: 70},
      argv: ['attack', '1', '/in.wav', '-f/out.wav', '0.12', '2', '30', '70', '-t1']},
    {name: 'search a chosen neighbourhood', mode: 2, parameters: {time: .47, envtype: 0},
      argv: ['attack', '2', '/in.wav', '-f/out.wav', '0.47', '2', '50', '200', '-t0']},
    {name: 'use the exact attack time', mode: 3, parameters: {time: .45},
      argv: ['attack', '3', '/in.wav', '-f/out.wav', '0.45', '2', '50', '200', '-t1']},
    {name: 'emphasise the file peak', mode: 4,
      argv: ['attack', '4', '/in.wav', '-f/out.wav', '2', '50', '200', '-t1']}
  ]
};
