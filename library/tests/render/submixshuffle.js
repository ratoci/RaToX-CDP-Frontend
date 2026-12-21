const {out, mix, config, sc, mono, sounds, fixedClock} = require('./submix-rewrite-helpers');
const cmd = m => ['shuffle', String(m), mix, out];
const a = 'mono-a.wav', b = 'mono-b.wav', st = 'stereo.wav';
module.exports = config({list: [
  sc('mode 1 duplicate selected lines', mono, {mode: 1, selectLines: [2, 3], argv: [...cmd(1), '-s2', '-e3'], expectedNames: [a,b,b,a,a,b]}),
  sc('mode 2 reverse names', mono, {mode: 2, argv: cmd(2), expectedNames: [b,a,b,a]}),
  sc('mode 3 randomise names', mono.replace('mono-a.wav 0.9','mono-b.wav 0.9'), {mode: 3, argv: cmd(3),
    clock: fixedClock, expectedNames: [b,a,b,b]}),
  sc('mode 4 use first selected name', mono, {mode: 4, parameters: {start: 2, end: 3}, argv: [...cmd(4), '-s2', '-e3'], expectedNames: [a,b,b,b]}),
  sc('mode 5 omit selected lines and close gap', mono, {mode: 5, parameters: {start: 2, end: 3}, argv: [...cmd(5), '-s2', '-e3'], times: [0,.3], expectedNames: [a,b]}),
  sc('mode 6 omit alternate lines', mono, {mode: 6, argv: cmd(6), times: [0,.6], expectedNames: [b,b]}),
  sc('SUBMIX-023: native partial range omits extra line', mono, {mode: 6, parameters: {end: 2}, argv: [...cmd(6), '-e2'], times: [0,.6], expectedNames: [b,b]}),
  sc('mode 7 duplicate and rename using an unreferenced loaded sound', 'mono-a.wav 0 1 1 L\nmono-a.wav 0.5 1 0.5 R\n',
    {mode: 7, replacement: b, argv: [...cmd(7), b], expectedNames: [a,b,a,b]}),
  sc('mode 7 bypass compatibility with -x', mono, {mode: 7, replacement: st, parameters: {start: 2, end: 3, noCheck: true},
    argv: [...cmd(7), st, '-s2', '-e3', '-x'], expectedNames: [a,b,st,a,st,b], warning: 'channel count does not match the loaded sound'}),
  sc('mode 7 rejects incompatible channel count', mono, {mode: 7, replacement: st, problem: 'SHUFFLE mode 7: newname must match every selected line’s channel count, unless -x is enabled.'}),
  sc('mode 7 missing new name', mono, {mode: 7, problem: 'Choose a loaded sound as newname in the sound table.'}),
  sc('reserved replacement name', mono, {mode: 7, sounds: [...sounds, [a, 'out.wav']], replacement: 'out.wav', problem: 'Rename out.wav (reserved output name).'}),
  sc('cannot delete the whole file', mono, {mode: 5, problem: 'SHUFFLE mode 5 would delete the whole mixfile; leave at least one sound line.'}),
  sc('omit on unsorted mixfile', 'mono-a.wav 1 1 1 L\nmono-b.wav 0 1 1 R\n', {mode: 5, parameters: {end: 1}, problem: 'SHUFFLE omission requires time-ordered lines. Use TIMEWARP mode 1 first.'}),
  sc('SUBMIX-023: single selected line refused', mono, {mode: 6, parameters: {start: 1, end: 1}, problem: 'SHUFFLE mode 6 needs at least two selected lines (SUBMIX-023: single-line selection can corrupt the output).'}),
  sc('reversed line range', mono, {mode: 1, parameters: {start: 3, end: 2}, problem: 'Last sound line (-e) must not precede first sound line (-s).'})
]});
