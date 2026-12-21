const {out, mix, list, config} = require('./submix-mixfile-helpers');
const mixfile = '; comment\nmono-a.wav 0.3 1 0.6 -1\nstereo.wav 0.1 2 0.8 L 1 R\n;mono-a.wav 1 1 1 C\n';
const params = {inputKind: 1};
module.exports = config({list: [
  ...[1, 2, 3].map((mode, i) => ({name: 'sound list mode ' + mode, mode, argv: ['sync', String(mode), list, out],
    tables: {[list]: 'mono-a.wav\nstereo.wav\n'}, times: [[.25, 0], [.5, 0], [0, 0]][i]})),
  ...[1, 2, 3].map((mode, i) => ({name: 'mixfile mode ' + mode, mode, parameters: params, mixfile,
    argv: ['sync', String(mode), mix, out], tables: {[mix]: mixfile}, times: [[0, .25], [0, .5], [0, 0]][i],
    expectedNames: mode === 3 ? ['mono-a.wav', 'stereo.wav'] : ['stereo.wav', 'mono-a.wav']})),
  {name: 'one sound is valid', mode: 1, sounds: ['mono-a.wav'], argv: ['sync', '1', list, out], times: [0]},
  {name: 'missing mixfile sound', mode: 1, parameters: params, mixfile: 'missing.wav 0 1 1 C\n', problem: 'Load the sound the mixfile names: missing.wav.'}
]});
