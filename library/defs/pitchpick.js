(() => {
  const S = SPECTRAL;
  SPECTRAL_PITCH.process('pick', {
    ...S.result('Selected-partial analysis'),
    intro: 'Keep bins near harmonics, octaves or a frequency pattern and suppress the other bins by the clarity amount.',
    modes: S.modes('Harmonic series', 'Octaves', 'Odd harmonics', 'Linear frequency steps', 'Displaced harmonics'),
    params: [
      S.number('fundamental', 'Fundamental', [10,S.nyq], 220, 'Hz', {modes: [1,2,3], rangeText: '10 Hz to Nyquist'}),
      S.curve('base', 'Fundamental', [10,S.nyq], 220, 'Hz', {native:'fundamental', modes: [4,5], rangeText: '10 Hz to Nyquist'}),
      S.curve('step', 'Frequency step', [10,S.nyq], 100, 'Hz', {native:'frqstep', modes: [4], rangeText: '10 Hz to Nyquist'}),
      S.curve('displacement', 'Frequency displacement', [(d,r) => -r / 2,S.nyq], 100, 'Hz',
        {native:'frqstep', modes: [5], rangeText: '−Nyquist to Nyquist'}),
      S.curve('clarity', 'Suppress other channels', [0,1], 1, '', {flag:'-c'})
    ],
    argv: ['fundamental','base','step','displacement','clarity'],
    notes: [{id:'PITCH-001', text:'The bundled engine takes two positional parameters in modes 4 and 5, as in its usage. It accepts both as breakpoints. CDP8 parstruct.c also declares an unused third slot for these modes.'}]
  });
})();
