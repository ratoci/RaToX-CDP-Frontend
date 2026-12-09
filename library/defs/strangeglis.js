(() => {
  const S = SPECTRAL;
  const rateLimit = (d, r, c, a) => 8 / S.hop(d, r, c, a);
  S.process('STRANGE', 'strangeglis', 'strange', 'glis', {
    ...S.result('Glissando analysis'),
    intro: 'Make rising or falling partials inside the changing spectral envelope of the source.',
    modes: S.modes('Shepard tones', 'Inharmonic glide', 'Self-glissando'),
    params: [...S.formants,
      S.curve('glisrate', 'Glissando rate', [(...args) => -rateLimit(...args), rateLimit], 1, 'semitones/s',
        {rangeText: '−8 to +8 semitones per analysis frame, expressed in semitones/s', view: [-24, 24]}),
      S.number('hzstep', 'Partial spacing', [S.width, (d, r) => S.nyq(d, r) / 2],
        (d, r, c, a) => Math.min(r / 4, Math.max(50, S.width(d, r, c, a))), 'Hz',
        {modes: [2], rangeText: 'one analysis channel width to Nyquist ÷ 2'}),
      S.number('topfrq', 'Top of spectrum', [5, S.nyq], null, 'Hz',
        {flag: '-t', optional: true, rangeText: '5 Hz to Nyquist', note: 'leave blank for Nyquist'})
    ],
    argv: ['@out', ...S.formantArgs, 'glisrate', 'hzstep', 'topfrq'],
    notes: [{id: 'STRANGE-001', text: 'Usage says topfrq must exceed twice the channel width. CDP accepts 5 Hz through Nyquist, and -t can be omitted.'},
      {id: 'STRANGE-005', text: 'Mode 3 with a downward (negative) rate is a CDP fault: the downward code writes one channel past the frequency array (strange.c). With the test sound every negative rate stopped with “memory access out of bounds”. In one test browser (headless Chromium on Linux) the tab crashed instead.'}]
  });
})();
