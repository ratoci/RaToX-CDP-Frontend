module.exports = {
  program: 'newsynth', generator: true,
  compareAudio(a, b, {mode}) {
    if (mode === 3) return a.length === b.length && a.some(v => v) && b.some(v => v);
    return a.equals(b);
  },
  list: [
    {name: 'additive spectrum with frequency sweep', mode: 1, duration: .15,
      automation: {frq: {curve: true, points: [[0, 220], [.15, 330]]}},
      argv: ['synthesis', '1', '/out.wav', '/spectrum.txt', '44100', '0.15', '/frq.txt']},
    {name: 'wave packets with independent envelope controls', mode: 2, duration: .15, parameters: {hold: true},
      automation: {narrowing: {value: 2}, centring: {value: -.2}}},
    {name: 'changing partials', mode: 3, duration: .6, parameters: {chans: 2}},
    {name: 'fractal spikes', mode: 4, duration: .15},
    {name: 'Duffing oscillator', mode: 5, duration: .15},
    {name: 'rate must be less than half the render', mode: 3, duration: .15,
      problem: 'Mean change interval must be shorter than half the duration.'}
  ]
};
