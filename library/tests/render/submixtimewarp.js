const {out, mix, config, sc, mono, fixedClock} = require('./submix-rewrite-helpers');
const cmd = m => ['timewarp', String(m), mix, out];
const a = 'mono-a.wav', b = 'mono-b.wav';
const rows = [
  [1, 'sort into chronological order', null, null, [0,.3,.9,1.4]],
  [2, 'reverse timing pattern', null, null, [0,.5,1.1,1.4]],
  [3, 'reverse timing and names', null, null, [0,.5,1.1,1.4], [b,a,b,a]],
  [4, 'freeze time gaps', null, null, [0,.3,.6,.9]],
  [5, 'freeze time gaps and names', null, null, [0,.3,.6,.9], [a,a,a,a]],
  [6, 'native random scatter', 'scatter', .5, [0,.38428,.94198,1.29491]],
  [7, 'shift times', 'shift', .2, [0,.5,1.1,1.6]],
  [8, 'add to gaps', 'add', .1, [0,.4,1.1,1.7]],
  [9, 'fixed gaps', 'fixed', .2, [0,.2,.4,.6]],
  [10, 'arithmetic creation', 'createAdd', 1.2, [0,.3,1.8,4.5]],
  [11, 'linear-factor creation', 'createMul', 1.2, [0,.3,.66,1.38]],
  [12, 'exponential creation', 'createExp', 1.2, [0,.3,.66,1.092]],
  [13, 'multiply gaps', 'enlarge', 1.2, [0,.36,1.08,1.68]],
  [14, 'arithmetic enlargement', 'enlargeAdd', 1.2, [0,1.5,4.5,8.6]],
  [15, 'linear-factor enlargement', 'enlargeMul', 1.2, [0,.36,1.8,3.6]],
  [16, 'exponential enlargement', 'enlargeExp', 1.2, [0,.36,1.224,2.088]]
];
module.exports = config({list: [
  ...rows.map(([mode, name, id, value, times, expectedNames]) => sc('mode ' + mode + ': ' + name,
    mode === 1 ? 'mono-a.wav 0.9 1 1 R\nmono-b.wav 0.3 1 1 C\nmono-a.wav 0 1 1 L\nmono-b.wav 1.4 1 1 L\n' : mono,
    {mode, ...(id ? {parameters: {[id]: value}} : {}), argv: [...cmd(mode), ...(id ? [String(value)] : [])],
      ...(mode === 6 ? {clock: fixedClock} : {}), ...(mode === 13 ? {openInMix: true} : {}), ...(times ? {times} : {}), ...(expectedNames ? {expectedNames} : {})})),
  sc('mode 6: native random scatter at a second clock seed', mono, {mode: 6, parameters: {scatter: .5}, clock: fixedClock + 1000,
    argv: [...cmd(6), '0.5'], times: [0,.28364,.91758,1.35158]}),
  sc('mode 7 negative Q and selected range flags', mono, {mode: 7, parameters: {shift: -.1}, selectLines: [2,3], argv: [...cmd(7), '-0.1','-s2','-e3'], times: [0,.2,.8,1.4]}),
  sc('mode 8 negative Q', mono, {mode: 8, parameters: {add: -.1}, argv: [...cmd(8), '-0.1'], times: [0,.2,.7,1.1]}),
  sc('mode 7 would generate negative time', mono, {mode: 7, parameters: {shift: -1}, problem: 'TIMEWARP would generate a negative entry time at sound line 2.'}),
  sc('mode 8 would generate negative time', mono, {mode: 8, parameters: {add: -1}, problem: 'TIMEWARP would generate a negative entry time at sound line 2.'}),
  sc('reverse only one sound line', mono, {mode: 2, parameters: {start: 2, end: 2}, problem: 'TIMEWARP reversal needs at least two selected sound lines.'}),
  sc('SUBMIX-024: scatter one-line mixfile', 'mono-a.wav 0 1 1 L\n', {mode: 6, problem: 'TIMEWARP scatter needs at least two sound lines (SUBMIX-024).'}),
  sc('reversed line range', mono, {mode: 9, parameters: {start: 3, end: 2}, problem: 'Last sound line (-e) must not precede first sound line (-s).'}),
  sc('scatter above legal range', mono, {mode: 6, parameters: {scatter: 1.1}, problem: /requires a value between 0 and 1/})
]});
