const {out, mix, config, sc, mono, stereo} = require('./submix-rewrite-helpers');
const cmd = ['attenuate', mix, out];
module.exports = config({list: [
  sc('scale mono and stereo including dB', stereo, {parameters: {gain: .5}, argv: [...cmd, '0.5'],
    levels: [[.354], [.4, .3], [.25]]}),
  sc('native zero gain (SUBMIX-019)', stereo, {parameters: {gain: 0}, argv: [...cmd, '0'], levels: [[0], [0, 0], [0]]}),
  sc('gain above unity', mono, {parameters: {gain: 2}, argv: [...cmd, '2'], levels: [[2], [1], [1.4], [2]]}),
  sc('selected sound lines skip comments and muted lines', mono, {parameters: {gain: .5}, selectLines: [2, 3],
    argv: [...cmd, '0.5', '-s2', '-e3'], levels: [[1], [.25], [.35], [1]], dropped: ['; comment', ';mono-b.wav 0.1 1 1 C']}),
  sc('start flag alone', mono, {parameters: {gain: .5, start: 3}, argv: [...cmd, '0.5', '-s3'], levels: [[1], [.5], [.35], [.5]]}),
  sc('SUBMIX-018: stereo right channel immediately after end is also scaled', stereo, {parameters: {gain: .5, end: 1},
    argv: [...cmd, '0.5', '-e1'], levels: [[.354], [.8, .3], [.5]]}),
  sc('SUBMIX-020: amplification widens the level field', mono, {parameters: {gain: 10}, argv: [...cmd, '10'], renderError: 'word alignment error: 2: convert_level()'}),
  sc('reversed line range', mono, {parameters: {start: 3, end: 2}, problem: 'Last sound line (-e) must not precede first sound line (-s).'}),
  sc('gain outside native range', mono, {parameters: {gain: 32768}, problem: /requires a value between 0 and 32767/}),
  sc('end beyond active line count', mono, {parameters: {end: 5}, problem: /requires a whole number between 1 and 4/})
]});
