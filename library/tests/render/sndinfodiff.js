// Render scenarios for SNDINFO DIFF (tests/render.js).
const b = {selector: '#lsLoad1', file: 'mono-b.wav', path: '/in2.wav'};
module.exports = {
  program: 'sndinfo', wav: 'mono-a.wav', textStdout: true,
  list: [
    {name: 'different lengths', auxWav: b, argv: ['diff', '/in.wav', '/in2.wav']},
    {name: 'continue past length, 3 differences', auxWav: b, parameters: {len: true, cnt: 3, thresh: .1}},
    {name: 'same sound twice', auxWav: {selector: '#lsLoad1', file: 'mono-a.wav', path: '/in2.wav'}},
    {name: 'one sound only', problem: /Load source 2/}
  ]
};
