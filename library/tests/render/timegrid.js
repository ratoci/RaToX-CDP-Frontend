const {automation} = require('./envel-fixtures.cjs');
module.exports = {
  program: 'envel', wav: 'gaps.wav', numberedWavs: true, numberedWavPrefix: '/out_', dataPanel: true,
  list: [
    {name: 'four numbered outputs', fileCount: 4, argv: ['timegrid', '/in.wav', '-f/out.wav', '4', '0.1', '3']},
    {name: 'three grids with breakpoint windows and splices', fileCount: 3, parameters: {count: 3},
      automation: {width: automation([[0, .075], [1.9, .13]]), splice: automation([[0, 3], [1.9, 9]])},
      argv: ['timegrid', '/in.wav', '-f/out.wav', '3', '/width.txt', '/splice.txt']}
  ]
};
