(() => {
  const S = SPECTRAL;
  S.process('HILITE', 'glisten', 'glisten', 'glisten', {
    ...S.result('Glisten analysis'),
    intro: "Play successive random subsets of the analysis channels.",
    params: [
      S.curve('grpdiv', 'Channel sets', [2, (d, r, c, a) => S.bins(d, r, c, a) - 1], 2, '', {rangeText: '2 to channel count minus one', integer: true}),
      S.curve('setdur', 'Set duration', [1, 1024], 8, 'frames', {integer: true}),
      S.curve('pitchshift', 'Random pitch range', [0, 12], 0, 'semitones', {flag: '-p'}),
      S.curve('durrand', 'Duration randomisation', [0, 1], 0, '', {flag: '-d'}),
      S.curve('divrand', 'Set-size randomisation', [0, 1], 0, '', {flag: '-v'})],
    argv: ['grpdiv', 'setdur', 'pitchshift', 'durrand', 'divrand'],
    notes: [{id: 'HILITE-002', text: "The usage calls grpdiv an exact divisor of the analysis channel count. The engine converts it to a power of two within its range. The page sends the entered value."}]
  });
})();
