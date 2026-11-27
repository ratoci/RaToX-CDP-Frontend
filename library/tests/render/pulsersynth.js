module.exports = {
  program: 'pulser', generator: true,
  list: [
    {name: 'fixed spectrum reports native mode 1 fault', mode: 1, duration: .25, renderError: 'CDP fault PULSERSYNTH-001'},
    {name: 'time-varying spectra', mode: 2, duration: .3,
      automation: {pitch: {curve: true, points: [[0, 60], [.3, 67]]}}, tables: {'/pitch.txt': '0 60\n0.3 67\n'}},
    {name: 'random spectra with explicit seed', mode: 3, duration: .3, parameters: {seed: 7}}
  ]
};
