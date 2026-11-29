const {automation} = require('./envel-fixtures.cjs');
module.exports = {
  program: 'envel', wav: 'stereo.wav', dataPanel: true,
  list: [
    {name: 'linear frequency curve', mode: 1, automation: {frequency: automation([[0, 2], [2, 8]]), depth: {value: .8}},
      argv: ['tremolo', '1', '/in.wav', '-f/out.wav', '/frequency.txt', '0.8', '1']},
    {name: 'log frequency curve includes a zero breakpoint', mode: 2, automation: {frequency: automation([[0, 0], [2, 8]]), depth: {value: .8}},
      argv: ['tremolo', '2', '/in.wav', '-f/out.wav', '/frequency.txt', '0.8', '1']}
  ]
};
