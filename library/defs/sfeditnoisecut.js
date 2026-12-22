// SFEDIT NOISECUT · definition for cdp-lib
// CDP: sfedit noisecut infile outfile splicelen noisfrq maxnoise mintone [-n]
// Ranges (cdp2k/tklib1.c, NOISE_SUPRESS): splicelen 0–50 ms (2); noisfrq 1000 Hz–Nyquist (6000); maxnoise 0–50 ms (0);
// mintone 0–1000 ms (15). The manual gives other ranges (NOISECUT-001). Mono input.
(function () {
  const S = window.SFEDIT_COMMON;
  CDP.process({
    key: 'sfeditnoisecut', ...SFEDIT_CMD('sfedit', 'noisecut'), title: 'SFEDIT NOISECUT', processId: 'cdp.sfedit.noisecut',
    paths: S.paths('NOISECUT', 'sfedit noisecut'), manual: 'sfeditnoisecut',
    intro: 'Finds the noisy parts of a mono sound (such as the sibilants of speech) and replaces them with silence, in place. With -n it keeps the noise and silences the rest.',
    params: [{id: 'splice', common: 'splice', native: 'splicelen', type: 'number', desc: 'Splice length', unit: 'ms', range: [0, 50], rangeText: '0–50 ms', init: 2},
      {id: 'noisfrq', native: 'noisfrq', type: 'number', desc: 'Frequency above which the signal counts as noise', unit: 'Hz', range: [1000, (_d, r) => r / 2], rangeText: '1000 Hz to half the sample rate', init: 6000},
      {id: 'maxnoise', native: 'maxnoise', type: 'number', desc: 'Longest noise segment left in place', unit: 'ms', range: [0, 50], rangeText: '0–50 ms', init: 0},
      {id: 'mintone', native: 'mintone', type: 'number', desc: 'Shortest tone segment kept', unit: 'ms', range: [0, 1000], rangeText: '0–1000 ms', init: 15},
      {id: 'noise', flag: '-n', type: 'switch', desc: 'Keep the noise instead of the tone (-n)'}],
    argv: ['splice', 'noisfrq', 'maxnoise', 'mintone', 'noise'],
    sourceCheck: S.mono,
    notes: [S.note('NOISECUT-001', 'Documentation. The manual gives maxnoise 1000–22050 ms and mintone 0–50 ms; CDP accepts maxnoise 0–50 ms and mintone 0–1000 ms. The page uses CDP’s ranges.'),
      S.note('NOISECUT-002', 'CDP stops with “Sound has no noise” when it finds no noise above noisfrq, and with “cannot achieve task” when nothing would be left.')]
  });
})();
