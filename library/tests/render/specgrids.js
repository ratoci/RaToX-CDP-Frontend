module.exports = require('./specnu-analysis-set')('specgrids', [
  {name: 'Split channel groups into four grids', parameters: {outfilecnt: 4, changrouping: 2}, outputFile: '/out0.ana', count: 4},
  {name: 'Reject a product that does not divide the channel count', parameters: {outfilecnt: 3}, problem: /exact divisor/}
]);
