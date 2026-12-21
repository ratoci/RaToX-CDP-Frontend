const {out, mix, config, sc, stereo, fixedClock} = require('./submix-rewrite-helpers');
const cmd = m => ['spacewarp', String(m), mix, out];
module.exports = config({list: [
  sc('mode 1 put all at same position', stereo, {mode: 1, parameters: {position: .4}, argv: [...cmd(1), '0.4'], panPairs: [[.4],[.4,.4],[.4]]}),
  sc('mode 2 narrow field', stereo, {mode: 2, parameters: {narrow: .5}, argv: [...cmd(2), '0.5'], panPairs: [[-.5],[-.5,.5],[0]]}),
  sc('mode 3 leftward sequence (SUBMIX-017)', stereo, {mode: 3, parameters: {q1: -.8, q2: .6}, argv: [...cmd(3), '-0.8','0.6'], panPairs: [[.6],[-.1,-.1],[-.8]]}),
  sc('mode 4 rightward sequence with reversed bounds', stereo, {mode: 4, parameters: {q1: .6, q2: -.8}, argv: [...cmd(4), '0.6','-0.8'], panPairs: [[-.8],[-.1,-.1],[.6]]}),
  sc('mode 5 random scatter', stereo, {mode: 5, parameters: {q1: -.8, q2: .6}, argv: [...cmd(5), '-0.8','0.6'],
    clock: fixedClock, panPairs: [[.3837],[-.3309,-.3309],[.5785]]}),
  sc('mode 6 alternating random halves', stereo, {mode: 6, parameters: {q1: -.8, q2: .6}, argv: [...cmd(6), '-0.8','0.6'],
    clock: fixedClock, panPairs: [[-.2081],[.3655,.3655],[-.1108]]}),
  sc('mode 7 invert alternate lines', stereo, {mode: 7, argv: cmd(7), panPairs: [[-1],[1,-1],[0]]}),
  sc('mode 8 select line by block', stereo, {mode: 8, selectLines: [2], argv: [...cmd(8), '2'], panPairs: [[-1],[1,-1],[0]]}),
  sc('mode 1 range flags select only stereo line', stereo, {mode: 1, selectLines: [2], parameters: {position: .25}, argv: [...cmd(1), '0.25','-s2','-e2'], panPairs: [[-1],[.25,.25],[0]]}),
  sc('mode 2 zero narrowing', stereo, {mode: 2, parameters: {narrow: 0}, argv: [...cmd(2), '0'], panPairs: [[-0],[-0,0],[0]]}),
  sc('mode 3 simultaneous entries cannot progress', 'mono-a.wav 0 1 1 C\nmono-b.wav 0 1 1 R\n', {mode: 3, problem: 'SPACEWARP modes 3–4 need selected sounds with different entry times.'}),
  sc('mode 8 line beyond range', stereo, {mode: 8, parameters: {line: 4}, problem: /requires a whole number between 1 and 3/}),
  sc('reversed active line range', stereo, {mode: 6, parameters: {start: 3, end: 2}, problem: 'Last sound line (-e) must not precede first sound line (-s).'})
]});
