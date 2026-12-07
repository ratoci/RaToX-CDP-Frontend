(() => {
  const S = SPECTRAL;
  S.process('FOCUS', 'focusaccu', 'focus', 'accu', {
    ...S.result('FocusAccu analysis'),
    intro: "Sustain each channel until louder analysis data appears in that channel.",
    params: [S.curve('decay', 'Decay factor', [0.001, 1], 1, 'per second', {flag: '-d'}),
      S.curve('glis', 'Glissando rate', [(d, r, c, a) => -.0625 / S.hop(d, r, c, a), (d, r, c, a) => .0625 / S.hop(d, r, c, a)], 0, 'octaves/s', {rangeText: '±1/16 octave per analysis frame', flag: '-g'})],
    argv: ['decay', 'glis']
  });
})();
