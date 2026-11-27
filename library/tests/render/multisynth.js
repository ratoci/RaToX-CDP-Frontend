module.exports = {
  program: 'multisynth', generator: true,
  compareAudio(a, b) { return a.length === b.length && a.some(v => v) && b.some(v => v); },
  list: [{name: 'two instrument notes, no jitter',
    argv: ['synth', '/out.wav', '/score.txt', '120', '-j0', '-o2'],
    tables: {'/score.txt': 'flute 0 60 0.8 24 24 64 0.8 24\n'}}]
};
