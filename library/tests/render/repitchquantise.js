module.exports = {
  program: 'repitch', wav: 'vox01.wav', pitchSource: {}, binaryModes: [1, 2],
  list: [
    {name: 'Major scale in all octaves', mode: 1, argv: ['quantise', '1', '/in.frq', '/out.frq', '/qset.txt', '-o'], tables: {'/qset.txt': '60 62 64 65 67 69 71\n'}},
    {name: 'Transposition file out, one octave only', mode: 2, parameters: {octaves: false}},
    {name: 'Empty set', mode: 1, preset: {qset: ' \n'}, problem: 'Enter at least one pitch in the set.'}
  ]
};
