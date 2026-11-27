const {program, generator} = require('./pulsersynth');
module.exports = {
  program, generator,
  list: [{name: 'fixed spectrum is sent to mode 2', duration: .3, tables: {'/fixed.txt': '0 1 1 2 .4\n0.3 1 1 2 .4\n'},
    argv: ['synth', '2', '/out.wav', '/fixed.txt', '0.3', '60', '0.01', '0.01', '0.02', '0.02', '0.08', '0.08',
      '0.15', '0', '-e1', '-E1', '-p0', '-a0', '-o0', '-b0', '-s1', '-S44100', '-c0']},
  {name: 'fixed spectrum renders held pitches at 16 kHz', duration: .44, parameters: {sr: 16000},
    timeline: {pitchRoll: true}, automation: {pitch: {curve: true, points: [[0, 60], [.15, 64], [.3, 67]]}},
    argv: ['synth', '2', '/out.wav', '/fixed.txt', '0.44', '/pitch.txt', '0.01', '0.01', '0.02', '0.02', '0.08', '0.08',
      '0.15', '0', '-e1', '-E1', '-p0', '-a0', '-o0', '-b0', '-s1', '-S16000', '-c0'],
    tables: {'/fixed.txt': '0 1 1 2 .4\n0.44 1 1 2 .4\n',
      '/pitch.txt': '0 60\n0.149953125 60\n0.149984375 64\n0.299953125 64\n0.299984375 67\n0.44 67\n'}}]
};
