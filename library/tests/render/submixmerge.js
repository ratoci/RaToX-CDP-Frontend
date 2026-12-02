// Commands and renders for SUBMIX MERGE (tests/render.js).
const second = {selector: '#lsLoad1', file: 'mono-b.wav', path: '/in2.wav'};
const argv = ['merge', '/in.wav', '/in2.wav', '-f/out.wav'];
module.exports = {
  program: 'submix', wav: 'mono-a.wav',
  list: [
    {name: 'defaults', auxWav: second, argv},
    {name: 'all five options', auxWav: second, parameters: {stagger: .2, skip: .1, skew: 2, start: .1, end: 1.2},
      argv: [...argv, '-s0.2', '-j0.1', '-k2', '-b0.1', '-e1.2']},
    {name: 'small times are sent in CDP decimal notation', auxWav: second, parameters: {start: 1e-8}, argv: [...argv, '-b0.00000001']},
    {name: 'skip without stagger (SUBMIX-002)', auxWav: second, parameters: {skip: .25}, argv: [...argv, '-j0.25']},
    {name: 'maximum stagger and minimum skew', auxWav: second, parameters: {stagger: 2, skew: 1 / 32767},
      argv: [...argv, '-s2', '-k0.00003051850947599719']},
    {name: 'maximum skew', auxWav: second, parameters: {skew: 32767}, argv: [...argv, '-k32767']},
    {name: 'mono and stereo sources (SUBMIX-001)', auxWav: {...second, file: 'stereo.wav'}, argv},
    {name: 'stagger greater than first source duration', auxWav: second, parameters: {stagger: 2.01},
      problem: 'Second sound entry (-s stagger, 0 s to length of sndfile1) requires a value between 0 and 2.'},
    {name: 'skip at the second source end', auxWav: second, parameters: {skip: 1.5},
      problem: 'Second sound skip (-j skip) must be before the end of sndfile2.'},
    {name: 'skew above the maximum', auxWav: second, parameters: {skew: 32768},
      problem: 'First-to-second gain ratio (-k skew, 1/32767–32767, 1 = equal gains) requires a value between 0.0000305 and 32767.'},
    {name: 'end before stagger', auxWav: second, parameters: {stagger: .3, end: .2},
      problem: 'Mix end (-e end) must be after the rounded entry of sndfile2.'},
    {name: 'end after zero but before rounded start', auxWav: second, parameters: {start: .25, end: .2},
      problem: 'Mix end (-e end) must be after the rounded mix start.'},
    {name: 'start skips the second sound', auxWav: second, parameters: {start: 1.7},
      problem: 'Mix start and skip together pass the end of sndfile2 after rounding.'}
  ]
};
