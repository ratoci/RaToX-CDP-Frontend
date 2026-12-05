(() => {
  const S = SPECTRAL;
  S.process('FOCUS', 'specfold', 'specfold', 'specfold', {
    ...S.result('Specfold analysis'),
    intro: "Rearrange a contiguous group of analysis channels.",
    params: [
      S.integer('stt', 'First channel', [1, (d, r, c, a) => S.bins(d, r, c, a) - 4], 1, 'channels',
        {rangeText: '1 to channel count minus four'}),
      S.integer('len', 'Channel count', [4, S.bins], 16, 'channels', {rangeText: '4 to the analysis channel count, even in mode 1'}),
      S.integer('cnt', 'Folds', [1, S.bins], 1, '', {modes: [1], rangeText: '1 to channel count, with fewer folds than selected channels'}),
      S.integer('seed', 'Random seed', [1, 64], 1, '', {modes: [3], common: 'seed'}),
      S.toggle('amps', '-a', 'Process amplitudes only')],
    argv: ['stt', 'len', 'cnt', 'seed', 'amps'],
    modes: S.modes('Fold', 'Invert', 'Randomise'),
    check: (s, c) => s.stt + s.len > c.source.bins ? 'Choose a group within the analysis channel count.'
      : c.mode === 1 && (s.len % 2 || s.cnt >= s.len) ? 'A fold needs an even group length and fewer folds than channels.' : '',
    notes: [{id: 'FOCUS-002', text: "The SPECFOLD usage calls the third mode mode 2 a second time and the source default start channel is below the accepted range. Mode 3 randomises. The page starts at channel 1."}]
  });
})();
