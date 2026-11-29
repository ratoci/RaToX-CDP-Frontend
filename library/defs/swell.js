// ENVEL SWELL, source-time peak with native linear or exponential slopes.
(() => {
  const {define, number, shape} = ENVEL;
  define('swell', {
    intro: 'Fade in to a selected source position, then fade out. Move the peak on the source waveform or enter its time.',
    params: [
      number('peak', 'peaktime', 'Peak time', [.005, d => d - .005], d => d * .5, {unit: 's', rangeText: '5 ms to 5 ms before the source end'}),
      shape('type', 'peaktype', 'Slope')
    ],
    markers: [{id: 'peak', label: 'Peak', get: s => s.peak, set: (s, t, c) => { s.peak = CDP.util.clamp(t, .005, c.d - .005); }, scale: (s, k) => { s.peak *= k; }}],
    argv: ['peak', 'type']
  });
})();
