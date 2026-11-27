(function () {
  const {curve, duration, number, pitch, toggle, process} = SYNTH_FIELDS;
  process('Spectra', 'synth', 'spectra', {
    intro: 'Generate a tone that varies around a centre frequency. Focus shapes the probability of excursions through the band.',
    timeline: duration([.1, 32767]),
    params: [
      pitch('frq', 'Centre frequency', [10, 48000], 440, 'Hz', {group: 'Band'}),
      curve('spread', 'Band spread', [0, 24000], 100, '', {rangeText: '0 to 24000 Hz, or 0 to sample rate / 20 as a ratio with -p', group: 'Band'}),
      curve('maxfoc', 'Maximum focus', [0, 1], .8, '', {group: 'Focus'}),
      curve('minfoc', 'Minimum focus', [0, 1], .2, '', {group: 'Focus'}),
      curve('timevar', 'Timing variation', [0, 1], .4, ''),
      number('sr', 'Sample rate', [16000, 96000], 44100, 'Hz', {native: 'srate', note: 'CDP rounds to Hz'}), toggle('ratio', '-p', 'Relative pitch spread')
    ],
    argv: ['@duration', 'frq', 'spread', 'maxfoc', 'minfoc', 'timevar', 'sr', 'ratio'],
    // CDP reads breakpoints once per analysis frame, with a 1024 / 8 sample hop.
    rollLookupRate: ({state}) => Math.round(state.sr) / 128,
    notes: [{id: 'SPECTRA-001', text: 'Centre frequency, spread, both focus bounds and timing variation accept breakpoint tables in the bundled engine.'}]
  });
})();
