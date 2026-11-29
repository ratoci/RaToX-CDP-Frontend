// ENVEL PLUCK reconstructs a noisy attack from the first cycle of a mono sound.
(() => {
  const {define, integer, number} = ENVEL;
  define('pluck', {
    mono: true,
    intro: 'Make a plucked attack from a waveform cycle. Set the attack endpoint at a zero crossing and give the length of the cycle that follows it.',
    params: [
      integer('start', 'startsamp', 'Pluck endpoint', [0, (d, rate) => Math.round(Math.min(d, 10)) * rate], 0, {unit: 'samples', rangeText: '0 to the rounded lesser of source duration and 10 s × sample rate'}),
      integer('wave', 'wavelen', 'Cycle length', [(_d, rate) => Math.round(rate / 10000), (_d, rate) => Math.round(rate / 20)], (_d, rate) => Math.round(rate / 220), {unit: 'samples', rangeText: 'sample lengths corresponding to 10000–20 Hz'}),
      integer('cycles', 'atkcycles', 'Attack cycles', [2, 32767], 32, {flag: '-a'}),
      number('decay', 'decayrate', 'Decay rate', [1, 64], 48, {flag: '-d'})
    ],
    argv: ['start', 'wave', 'cycles', 'decay'],
    check: (s, c) => s.start + s.wave > c.source.samples.length ? 'The selected waveform cycle must fit inside the source.' : ''
  });
})();
