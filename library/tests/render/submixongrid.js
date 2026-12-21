const {out, config} = require('./submix-mixfile-helpers');
const cmd = ['ongrid', 'mono-a.wav', 'stereo.wav', out, '/grid.txt'];
module.exports = config({dataPanel: true, list: [
  {name: 'plain grid with names preserved', grid: '0 begin\n0.5 later\n', argv: cmd, tables: {'/grid.txt': '0 begin\n0.5 later\n'}, times: [0, .5],
    markers: [{time: 0, used: true}, {time: .5, used: true}]},
  {name: 'marked subset and unmarked grid points', grid: '0 unused\nx0.2 A\n0.5 unused\nx0.7 B\n1 unused\n',
    argv: cmd, times: [.2, .7], markers: [{time: 0, used: false}, {time: .2, used: true}, {time: .5, used: false}, {time: .7, used: true}, {time: 1, used: false}]},
  {name: 'equal times and surplus time', grid: '0\n0\n4\n', argv: cmd, times: [0, 0], markers: [{time: 0, used: true}, {time: 0, used: true}, {time: 4, used: false}]},
  {name: 'paste through Data files panel', paste: {path: '/grid.txt', text: 'x0.1 A\nx0.3 B\n', edit: true}, argv: cmd, times: [.1, .3],
    tables: {'/grid.txt': 'x0.1 A\nx0.3 B\n'}, markers: [{time: .1, used: true}, {time: .3, used: true}]},
  {name: 'invalid time', grid: '0\n-1\n', problem: 'Grid line 2: time must be a nonnegative number (s).'},
  {name: 'descending time', grid: '0.5\n0\n', problem: 'Grid line 2: selected times must be in ascending order.'},
  {name: 'too few marked times', grid: '0\nx0.5\n', problem: 'Grid needs at least one selected time per sound (1 times for 2 sounds).'},
  {name: 'one sound is insufficient', sounds: ['mono-a.wav'], problem: 'Load at least 2 sounds (CDP requires this many input files).'}
]});
