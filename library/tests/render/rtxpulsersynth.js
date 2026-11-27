const {program, generator} = require('./pulsersynth');
module.exports = {
  program, generator,
  list: [{name: 'fixed spectrum is sent to mode 2', duration: .3, tables: {'/fixed.txt': '0 1 1 2 .4\n0.3 1 1 2 .4\n'},
    argv: ['synth', '2', '/out.wav', '/fixed.txt', '0.3', '60', '0.01', '0.01', '0.02', '0.02', '0.08', '0.08',
      '0.15', '0', '-e1', '-E1', '-p0', '-a0', '-o0', '-b0', '-s1', '-S44100', '-c0']}]
};
