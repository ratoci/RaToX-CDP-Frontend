module.exports = {
  program: 'pulser', generator: true,
  list: [
    {name: 'fixed spectrum reports native mode 1 fault', mode: 1, duration: .25, renderError: 'CDP fault PULSERSYNTH-001'},
    {name: 'time-varying spectra', mode: 2, duration: .3,
      automation: {pitch: {curve: true, points: [[0, 60], [.3, 67]]}}, tables: {'/pitch.txt': '0 60\n0.3 67\n'}},
    {name: 'held packet pitches at 32 kHz without a source WAV', mode: 2, duration: .44, parameters: {sr: 32000},
      timeline: {pitchRoll: true}, automation: {pitch: {curve: true, points: [[0, 60], [.15, 64], [.3, 67]]}},
      argv: ['synth', '2', '/out.wav', '/spectra.txt', '0.44', '/pitch.txt', '0.01', '0.01', '0.02', '0.02', '0.08', '0.08',
        '0.15', '0', '-e1', '-E1', '-p0', '-a0', '-o0', '-b0', '-s1', '-S32000', '-c0'],
      tables: {'/pitch.txt': '0 60\n0.1499765625 60\n0.1499921875 64\n0.2999765625 64\n0.2999921875 67\n0.44 67\n'}},
    {name: 'random spectra with explicit seed', mode: 3, duration: .3, parameters: {seed: 7}}
  ]
};
