const {automation} = require('./envel-fixtures.cjs');
module.exports = {
  program: 'envel', generator: true, binaryResult: true, dataPanel: true,
  list: [1, 2, 3, 4].map(mode => ({name: 'binary cycles, shape ' + mode, mode, duration: 1,
    parameters: {phase: .1},
    automation: {cell: automation([[0, .2], [1, .4]]), ...(mode === 4 ? {} : {trough: automation([[0, .1], [1, .3]])})},
    argv: ['cyclic', String(mode), '/out.evl', ...(mode === 4 ? ['/shape.txt'] : []),
      '20', '1', '/cell.txt', '0.1', ...(mode === 4 ? [] : ['/trough.txt', '1'])]}))
};
