// Commands and renders for both SUBMIX CROSSFADE modes (tests/render.js).
const second = {selector: '#lsLoad1', file: 'mono-b.wav', path: '/in2.wav'};
const args = m => ['crossfade', String(m), '/in.wav', '/in2.wav', '-f/out.wav'];
module.exports = {
  program: 'submix', wav: 'mono-a.wav',
  list: [
    {name: 'linear defaults', mode: 1, auxWav: second, argv: args(1)},
    {name: 'cosine defaults', mode: 2, auxWav: second, argv: args(2)},
    {name: 'linear with stagger, begin and end', mode: 1, auxWav: second, parameters: {stagger: .25, begin: .4, end: 1},
      argv: [...args(1), '-s0.25', '-b0.4', '-e1']},
    {name: 'begin equals sub-sector stagger (SUBMIX-003)', mode: 1, auxWav: second, parameters: {stagger: .001, begin: .001},
      argv: [...args(1), '-s0.001', '-b0.001']},
    {name: 'end at sum of source durations (SUBMIX-003)', mode: 1, auxWav: second, parameters: {end: 3.5},
      argv: [...args(1), '-e3.5']},
    {name: 'minimum cosine exponent', mode: 2, auxWav: second, parameters: {powfac: .125}, argv: [...args(2), '-p0.125']},
    {name: 'maximum cosine exponent', mode: 2, auxWav: second, parameters: {powfac: 8}, argv: [...args(2), '-p8']},
    {name: 'exponent below minimum', mode: 2, auxWav: second, parameters: {powfac: .124},
      problem: 'Cosine fade exponent (-p powfac, mode 2, 0.125–8, 1 = standard cosine) requires a value between 0.125 and 8.'},
    {name: 'end beyond sum of source durations', mode: 1, auxWav: second, parameters: {end: 3.501},
      problem: 'Crossfade end (-e end) cannot exceed the sum of the two source durations.'},
    {name: 'begin before second source entry', mode: 1, auxWav: second, parameters: {stagger: .3},
      problem: 'Crossfade begin (-b begin) must be at or after the second sound entry after rounding to frames.'},
    {name: 'overlap shorter than one frame', mode: 1, auxWav: second, parameters: {begin: 1.49999},
      problem: 'Crossfade begin (-b begin) must be before the end of sndfile2.'},
    {name: 'channel mismatch', mode: 1, auxWav: {...second, file: 'stereo.wav'}, problem: 'Both sounds must have the same channel count.'}
  ]
};
