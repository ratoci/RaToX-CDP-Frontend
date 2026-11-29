const {automation} = require('./envel-fixtures.cjs');
module.exports = {
  program: 'tremolo', wav: 'stereo.wav', dataPanel: true,
  list: [1, 2].map(mode => ({name: 'narrowed width, mode ' + mode, mode, parameters: {fineness: 6},
    automation: {frequency: automation([[0, 2], [2, 7]]), depth: automation([[0, .25], [2, .8]])},
    argv: ['tremolo', String(mode), '/in.wav', '-f/out.wav', '/frequency.txt', '/depth.txt', '1', '6']}))
};
