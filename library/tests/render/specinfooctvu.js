module.exports = {
  program: 'specinfo', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, 
  list: [{name: 'Octave energy with explicit centre', parameters: {time_step: 25, fundamental: 400},
    argv: ['octvu', '/in.ana', '/out.txt', '25', '-f400']}, {name: 'Use the native octave centre'}]
};
