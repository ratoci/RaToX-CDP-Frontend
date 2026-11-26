// The single-file SEQUENCE has nodePreset()/restore() and command().
module.exports = {
  wavs: ['mono-a.wav'],
  old: {
    apply: `const p = nodePreset();
      p.parameters.events = sc.events.map(([t, pitch, gain], i) => ({id: 'event-' + (i + 1), timeSeconds: t, semitones: pitch, gain}));
      if (sc.atten !== undefined) p.parameters.attenuation = sc.atten;
      restore(p); return nodePreset();`,
    problem: `return validation().errors[0] || '';`,
    command: true,
    result: 'result'
  },
  cases: [
    {name: 'three events', events: [[0, 0, 1], [.5, 7, .8], [1.25, -5, .6]]},
    {name: 'microtones, unisons, attenuation 0.5', atten: .5, events: [[0, .5, 1], [0, .5, .5], [.75, -12.25, 1], [2, 24, .3]]},
    {name: 'tiny time and gain (no exponent)', events: [[1e-7, 0, 3e-7], [2.5e-6, 2, 1]]},
    {name: 'stereo, wide range', wavs: ['stereo.wav'], events: [[0, -24, 1], [1, 36, 1], [1.5, 0, .5]]},
    {name: 'long score', events: Array.from({length: 30}, (_, i) => [i * .137, ((i * 5) % 25) - 12, .2 + (i % 4) / 5])}
  ]
};
