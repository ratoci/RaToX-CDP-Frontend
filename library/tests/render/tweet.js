// Render scenarios for TWEET (tests/render.js). The pitch trace is CDP's own for vox01.wav (psow-trace.js).
const points = require('./psow-trace');
const trace = {pitchTrace: {points, shape: 'linear'}};
module.exports = {
  program: 'tweet', wav: 'vox01.wav', dataPanel: true,
  list: [
    {name: 'mode 1, 4 peaks', mode: 1, preset: {...trace, regionText: ''}, parameters: {minlevel: 0}, automation: {pkcnt: {value: 4}, chirp: {value: 0}},
      argv: ['tweet', '1', '/in.wav', '/out.wav', '0', '/pitch.txt', '0', '4', '0']},
    {name: 'mode 1, excluded area, chirp, -w', mode: 1, preset: {...trace, regionText: '0.3 0.6'}, parameters: {minlevel: -30, win: true}, automation: {pkcnt: {value: 12}, chirp: {value: 5}},
      tables: {'/exclude.txt': '0.3 0.6\n'}},
    {name: 'mode 2, 1000 Hz (above the usage text range)', mode: 2, preset: {...trace, regionText: ''}, automation: {frq: {value: 1000}, chirp: {value: 2}}},
    {name: 'mode 3, noise', mode: 3, preset: {...trace, regionText: '0.1 0.2\n0.5 0.7'}, parameters: {minlevel: -20},
      argv: ['tweet', '3', '/in.wav', '/out.wav', '/exclude.txt', '/pitch.txt', '-20']},
    {name: 'pkcnt above 200', mode: 1, preset: {...trace, regionText: ''}, automation: {pkcnt: {value: 201}}, problem: /pkcnt|Peaks/}
  ]
};
