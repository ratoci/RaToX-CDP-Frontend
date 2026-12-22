// Render scenarios for MODIFY CONVOLVE (tests/render.js). The convolving sound is short (100 samples) to keep renders fast.
module.exports = {
  program: 'modify', wav: 'mono-a.wav', dataPanel: true,
  list: [
    {name: 'mode 1', mode: 1, auxWav: {selector: '#lsLoad1', file: 'cycle-100.wav', path: '/in2.wav'}},
    {name: 'mode 2 transposition curve', mode: 2, auxWav: {selector: '#lsLoad1', file: 'cycle-100.wav', path: '/in2.wav'},
      automation: {trans: {curve: true, points: [[0, 2], [2, 7]]}}, tables: {'/trans.txt': '0 2\n2 7\n'}},
    {name: 'mode 2 transposition on the roll, linear transition', mode: 2, auxWav: {selector: '#lsLoad1', file: 'cycle-100.wav', path: '/in2.wav'}, timeline: {pitchRoll: true},
      automation: {trans: {curve: true, points: [[0, 2], [1, 7]], slides: [['linear', .3], null]}}},
    {name: 'mode 2 negative lowest value passes', mode: 2, auxWav: {selector: '#lsLoad1', file: 'cycle-100.wav', path: '/in2.wav'}, automation: {trans: {value: -3}}},
    {name: 'mode 2 lowest value 0 (CONVOLVE-001)', mode: 2, auxWav: {selector: '#lsLoad1', file: 'cycle-100.wav', path: '/in2.wav'}, automation: {trans: {value: 0}},
      problem: /lowest value of 0 always fails/},
    {name: 'mode 1 second sound longer', mode: 1, wav: 'mono-b.wav', auxWav: {selector: '#lsLoad1', file: 'mono-a.wav', path: '/in2.wav'},
      problem: 'The convolving sound (insndfile2) cannot be longer than the sound to convolve (insndfile1).'},
    {name: 'mode 1 channel mismatch', mode: 1, auxWav: {selector: '#lsLoad1', file: 'stereo.wav', path: '/in2.wav'}, problem: 'Both sounds must have the same channel count.'}
  ]
};
