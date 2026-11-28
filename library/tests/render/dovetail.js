module.exports = {
  program: 'envel', wav: 'stereo.wav', dataPanel: true,
  list: [
    {name: 'independent slopes', mode: 1, parameters: {start: .2, end: .35, intype: 0},
      argv: ['dovetail', '1', '/in.wav', '-f/out.wav', '0.2', '0.35', '0', '1', '-t0']},
    {name: 'double exponential, grouped sample units', mode: 2, parameters: {start: .1, end: .2, times: 2},
      argv: ['dovetail', '2', '/in.wav', '-f/out.wav', '4410', '8820', '-t2']},
    {name: 'overlapping fades blocked', mode: 1, parameters: {start: 1.5, end: 1.2}, problem: /fit within/}
  ]
};
