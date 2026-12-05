(() => {
  const S = SPECTRAL;
  S.process('HILITE', 'hilitefilter', 'hilite', 'filter', {
    ...S.result('HiliteFilter analysis'),
    intro: "Filter partials by frequency in each analysis frame.",
    params: [
      S.curve('frq1', 'Cutoff or lower edge', [10, S.nyq], 440, 'Hz', {rangeText: '10 Hz to Nyquist'}),
      S.curve('frq2', 'Upper edge', [10, S.nyq], 1760, 'Hz', {rangeText: '10 Hz to Nyquist', modes: [7, 8, 9, 10, 11, 12]}),
      S.curve('Q', 'Filter skirt width', [1, S.nyq], 20, 'Hz', {rangeText: '1 Hz to Nyquist'}),
      S.number('gain', 'Output gain', [0, 10000], 1, '', {modes: [5, 6, 11, 12], common: 'gain'})],
    argv: ['frq1', 'frq2', 'Q', 'gain'],
    modes: S.modes('High-pass', 'High-pass, normalised', 'Low-pass', 'Low-pass, normalised',
      'High-pass with gain', 'Low-pass with gain', 'Band-pass', 'Band-pass, normalised',
      'Notch', 'Notch, normalised', 'Band-pass with gain', 'Notch with gain')
  });
})();
