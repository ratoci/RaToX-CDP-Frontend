(() => {
  const S = SPECTRAL;
  S.process('SPECNU', 'specnusqueeze', 'specnu', 'squeeze', {
    ...S.result('Squeezed analysis'),
    intro: 'Compress the frequency axis towards the centre frequency.',
    params: [
      S.curve('centrefrq', 'Centre frequency', [0, S.nyq], 440, 'Hz', {rangeText: '0 Hz to Nyquist'}),
      S.curve('squeeze', 'Frequency scaling around the centre', [(...args) => 1 / S.bins(...args), 1], .5, '',
        {rangeText: '1 ÷ analysis channels to 1', view: [0, 1]})
    ],
    argv: ['centrefrq', 'squeeze']
  });
})();
