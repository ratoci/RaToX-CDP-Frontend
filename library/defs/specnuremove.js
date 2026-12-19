(() => {
  const S = SPECTRAL;
  const hz = midi => 440 * 2 ** ((midi - 69) / 12);
  S.process('SPECNU', 'specnuremove', 'specnu', 'remove', {
    ...S.result('Analysis with harmonic selection'),
    intro: 'Suppress a pitch range and its harmonics, or retain them and suppress the rest. A search range of an octave or more selects the whole band from the lower pitch to the search limit.',
    modes: S.modes('Remove the harmonics', 'Remove everything else'),
    params: [
      S.number('midimin', 'Lower search pitch', [0, 127], 60, 'MIDI'),
      S.number('midimax', 'Upper search pitch', [0, 127], 60, 'MIDI'),
      S.number('rangetop', 'Harmonic search limit', [0, S.nyq], (d, r) => Math.min(6000, S.nyq(d, r)), 'Hz',
        {rangeText: '0 Hz to Nyquist'}),
      S.curve('atten', 'Attenuation of suppressed components', [0, 1], 1, '', {rangeText: '0 = none, 1 = full'})
    ],
    argv: ['midimin', 'midimax', 'rangetop', 'atten'],
    check(s, ctx) {
      if (!ctx.command().tables['/atten.txt'] && Math.abs(ctx.curves.valueAt('atten', 0)) < .000002)
        return 'Attenuation is zero: spectrum will not be changed.';
      if (s.rangetop < hz(Math.min(s.midimin, s.midimax))) return 'Upper search limit means there are no pitches to search for.';
      return '';
    },
    notes: [{id: 'SPECNU-001', text: 'standalone/specnu.c takes two fixed MIDI bounds and no pitch file. Only attenuation can read a breakpoint file.'}]
  });
})();
