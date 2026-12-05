module.exports = {
  program: 'get_partials', wav: 'mono-b.wav', analysisSource: {flags: ['-c128']}, 
  list: [{name: 'Get partials by frequency', mode: 3, parameters: {fundamental: 220, time: .1}, argv: ['harmonic', '3', '/in.ana', '/out.txt', '220', '0.01', '0.1']},
    {name: 'Get partials as MIDI', mode: 4, parameters: {fundamental: 220, time: .1, varibank: true}},
    {name: 'Single-frame mode checks the input', mode: 1, problem: /single-frame/}]
};
