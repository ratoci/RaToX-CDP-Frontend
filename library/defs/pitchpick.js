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
    errorHint: (_s,c,e) => c.mode>=4 && /brkpnt_files not permitted/.test(e) ?
      ' (PITCH-001: set fundamental and frqstep to fixed values.)' : '',
    notes: [{id:'PITCH-001', text:'CDP8 parstruct.c lists breakpoint-capable positional arguments for modes 4 and 5. The bundled engine takes two fixed values and rejects breakpoint files for fundamental and frqstep. Use the fixed controls there. Clarity accepts curves in all five modes.'}]
  });
})();
