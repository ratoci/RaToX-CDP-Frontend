module.exports = require('./specnu-analysis-set')('specnu', [
  {name: 'Slice channel groups with a width curve', mode: 1, count: 2, outputFile: '/ou1.ana',
    automation: {widthChannels: {curve: true, points: [[0, 1], [1, 2]]}}},
  {name: 'Slice equal-width frequency bands', mode: 2, count: 2, outputFile: '/ou1.ana'},
  {name: 'Slice equal-width pitch bands', mode: 3, count: 2, outputFile: '/ou1.ana'},
  {name: 'Slice harmonics from a pitch breakpoint file', mode: 4, count: 10, outputFile: '/ou1.ana',
    paste: {path: '/pitch.txt', text: '0 2000\n1 2200\n'}},
  {name: 'Invert the spectrum', mode: 5, count: 1},
  {name: 'Reject too many channel groups', mode: 1, parameters: {bandcnt: 32},
    automation: {widthChannels: {value: 4}}, problem: /Insufficient channels/},
  {name: 'Reject insufficient frequency bandwidth', mode: 2, parameters: {bandcnt: 32},
    automation: {widthHz: {value: 5000}}, problem: /Insufficient bandwidth/},
  {name: 'Reject malformed pitch data', mode: 4, paste: {path: '/pitch.txt', text: '1 440\n0 440\n'}, problem: /increasing time/}
]);
