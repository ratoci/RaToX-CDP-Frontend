(() => {
  const S = SPECTRAL;
  const edgeMin = (d, r, c, a) => S.width(d, r, c, a) / 4;
  const edgeMax = (d, r, c, a) => S.nyq(d, r) - edgeMin(d, r, c, a);
  const edge = (id, desc, init, modes) => S.curve(id, desc, [edgeMin, edgeMax], init, 'Hz',
    {modes, rangeText: '¼ channel width to Nyquist minus ¼ channel width'});
  const result = S.result('Frequency-shifted analysis');
  S.process('STRANGE', 'strangeshift', 'strange', 'shift', {
    ...result,
    modules: [...result.modules, {use: 'shiftSpectrum'}],
    intro: 'Add the same number of hertz to each partial in the selected region of the spectrum.',
    modes: S.modes('Whole spectrum', 'Above a frequency', 'Below a frequency', 'Between two frequencies', 'Outside two frequencies'),
    params: [
      S.curve('frqshift', 'Frequency shift', [(d, r) => -S.nyq(d, r), S.nyq], 0, 'Hz',
        {rangeText: '−Nyquist to +Nyquist', view: [-2000, 2000], group: 'Shift'}),
      edge('frq_divide', 'Dividing frequency', edgeMin, [2, 3]),
      edge('frqlo', 'Low frequency boundary', edgeMin, [4, 5]),
      edge('frqhi', 'High frequency boundary', edgeMax, [4, 5]),
      S.toggle('logInterp', '-l', 'Logarithmic interpolation')
    ],
    argv: ['frqshift', 'frq_divide', 'frqlo', 'frqhi', 'logInterp'],
    notes: [{id: 'STRANGE-002', text: 'With -l, CDP interpolates between same-sign nonzero values logarithmically and across zero or sign changes linearly. Between and Outside use the two bounds as entered.'}]
  });
})();
