const {out, mix, list, config} = require('./submix-mixfile-helpers');
const cmd = ['syncattack', list, out], plainList = 'mono-a.wav\nstereo.wav\n';
const mixfile = '; comment\nmono-a.wav 0.3 1 0.6 -1\nstereo.wav 0.1 2 0.8 L 1 R\n';
module.exports = config({list: [
  {name: 'native default divisor 1 (SUBMIX-016)', argv: cmd, tables: {[list]: plainList}},
  ...[2, 4, 8, 16, 32].map(divisor => ({name: 'scan divisor ' + divisor, parameters: {divisor}, argv: [...cmd, '-w' + divisor]})),
  {name: 'peak-power search flag', parameters: {power: true}, argv: [...cmd, '-p']},
  {name: 'sound list with bounded search and reordered sounds', search: {'mono-a.wav': [.1, .5]}, order: ['stereo.wav', 'mono-a.wav'],
    parameters: {divisor: 32, power: true}, argv: [...cmd, '-w32', '-p'], tables: {[list]: 'stereo.wav\nmono-a.wav 0.1 0.5\n'}},
  {name: 'search end beyond sound is allowed', search: {'mono-a.wav': [.1, 5]}, argv: cmd, tables: {[list]: 'mono-a.wav 0.1 5\nstereo.wav\n'}},
  {name: 'existing mixfile, keep native levels and pans', parameters: {inputKind: 1}, mixfile,
    argv: ['syncattack', mix, out], tables: {[mix]: mixfile}, expectedNames: ['stereo.wav', 'mono-a.wav']},
  {name: 'invalid divisor', parameters: {divisor: 3}, problem: 'Scan window divisor (-w) must be 1, 2, 4, 8, 16 or 32.'},
  {name: 'one bound missing', search: {'mono-a.wav': [null, .5]}, problem: /Search bounds for mono-a.wav must both be nonnegative and more than/},
  {name: 'interval too short', search: {'mono-a.wav': [0, .0001]}, problem: /Search bounds for mono-a.wav must both be nonnegative and more than/},
  {name: 'start beyond sound end', search: {'mono-a.wav': [2, 3]}, problem: /Search start for mono-a.wav must be before the effective file end/},
  {name: 'missing mixfile sound', parameters: {inputKind: 1}, mixfile: 'missing.wav 0 1 1 C\n', problem: 'Load the sound the mixfile names: missing.wav.'}
]});
