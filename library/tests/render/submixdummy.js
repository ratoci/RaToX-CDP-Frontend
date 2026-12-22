const {out, config} = require('./submix-mixfile-helpers');
module.exports = config({list: [
  {name: 'mode 1: simultaneous mono and stereo', mode: 1, argv: ['dummy', '1', 'mono-a.wav', 'stereo.wav', out], times: [0, 0]},
  {name: 'mode 2: reordered consecutive sounds', mode: 2, order: ['stereo.wav', 'mono-a.wav'],
    argv: ['dummy', '2', 'stereo.wav', 'mono-a.wav', out], expectedNames: ['stereo.wav', 'mono-a.wav'], times: [0, 2.5], openInMix: true},
  {name: 'mode 3: first left, remaining right', mode: 3, sounds: ['mono-a.wav', 'mono-b.wav', ['mono-a.wav', 'third sound.wav']],
    argv: ['dummy', '3', 'mono-a.wav', 'mono-b.wav', 'third_sound.wav', out], times: [0, 0, 0], pans: [-1, 1, 1]},
  {name: 'mode 3 refuses stereo', mode: 3, problem: 'DUMMY mode 3 accepts mono sounds only.'},
  {name: 'no sounds', mode: 1, sounds: [], problem: 'Load sounds for the ordered list.'},
  {name: 'one sound is insufficient', mode: 1, sounds: ['mono-a.wav'], problem: 'Load at least 2 sounds (CDP requires this many input files).'}
]});
