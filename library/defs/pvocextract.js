(() => {
  const P = PVOC_FIELDS;
  P.process('pvoc', 'extract', 'pvocextract', {
    mono: true,
    intro: 'Analyse a mono WAV and resynthesize selected analysis channels. Select odd or even channels, a channel range, or both.',
    params: [
      ...P.fft(),
      {id: 'dochans', label: 'Channel selection (-d dochans, 0 all, 1 odd, 2 even)', type: 'choice',
        options: ['All', 'Odd', 'Even'], args: ['', '-d1', '-d2'], init: 1},
      {id: 'lochan', flag: '-l', native: 'lochan', desc: 'Lowest analysis channel', type: 'integer', range: [0, 16384],
        rangeText: '0–16384, clamped to half the entered FFT points', init: 0, omitWhen: s => !s.lochan},
      {id: 'hichan', flag: '-h', native: 'hichan', desc: 'Highest analysis channel', type: 'integer', range: [0, 16384],
        rangeText: '0–16384, 0 uses the top channel, clamped to half the entered FFT points', init: 0, omitWhen: s => !s.hichan},
      {id: 'float', flag: '-f', desc: 'Floating-point WAV', type: 'switch', init: true, states: ['source sample format', 'float32'],
        note: 'bundled PCM workaround, see Engine notes'}
    ],
    argv: ['points', 'overlap', 'dochans', 'lochan', 'hichan'],
    outputPath: (_mode, s) => (s.float ? '-f' : '') + '/out.wav',
    check: s => s.dochans || s.lochan || s.hichan ? '' : 'Select odd or even channels or enter a nonzero channel bound.',
    readout: s => {
      const bound = Math.floor(s.points / 2);
      return 'Channels ' + Math.min(s.lochan, bound) + '–' + (s.hichan ? Math.min(s.hichan, bound) : bound) +
        ' · ' + P.actualPoints(s.points) + ' effective FFT points';
    },
    notes: [
      {id: 'PVOC-001', text: 'FFT points round up to even. CDP clamps the channel bounds against half the entered FFT size before the even rounding.'},
      {id: 'PVOC-002', text: 'The bundled engine fails to write a default PCM result from a PCM source. The marked float option sends CDP’s native -f output flag and defaults on. Turn it off to use the source format. CDP also rejects a run with no channel selection or nonzero bound.'}
    ]
  });
})();
