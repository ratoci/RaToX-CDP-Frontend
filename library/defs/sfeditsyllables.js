// SFEDIT SYLLABLES · definition for cdp-lib
// CDP: sfedit syllables mode infile outfile cuttimes dovetail splice [-p]
// Modes: 1 seconds, 2 sample count, 3 grouped-sample count. cuttimes: the start of each syllable and the end of the last
// one (SYLLTIMES); the manual describes start–end pairs, CDP reads a list (SYLLABLES-001). dovetail 0–20 ms, splice
// 1–20 ms (cdp2k/tklib1.c, SYLLABS). Outputs: <outfile>1, <outfile>2 …
(function () {
  const S = window.SFEDIT_COMMON;
  CDP.process({
    key: 'sfeditsyllables', ...SFEDIT_CMD('sfedit', 'syllables'), title: 'SFEDIT SYLLABLES', processId: 'cdp.sfedit.syllables',
    paths: S.paths('SYLLABLES', 'sfedit syllables'), manual: 'sfeditsyllables', output: '-f', dataPanel: true,
    intro: 'Cuts a sound into its successive syllables, each into its own file, with a small overlap (dovetail) at each cut so that the syllable edges are kept.',
    modes: S.UNIT_MODES,
    params: [{id: 'dovetail', native: 'dovetail', type: 'number', desc: 'Overlap allowed at each cut', unit: 'ms', range: [0, 20], rangeText: '0–20 ms', init: 5},
      {id: 'splice', common: 'splice', native: 'splice', type: 'number', desc: 'Splice window', unit: 'ms', range: [1, 20], rangeText: '1–20 ms', init: 10},
      {id: 'pairs', flag: '-p', type: 'switch', desc: 'Cut pairs of syllables (-p)'}],
    modules: [{use: 'sourceCuts', modes: [1, 2, 3], file: '/cuts.txt', label: 'Syllable boundaries (cuttimes: each syllable start, then the end of the last)', ends: true, min: 2, gap: .02, init: '0.1 0.5 0.9 1.3', unit: S.unit,
      message: 'Place at least two times: the start of each syllable and the end of the last one, at least 20 ms apart.'},
      {use: 'numberedWavs', label: 'Syllable'}],
    outputPath: () => '-f/out', outPattern: '^out\\d+\\.wav$',
    argv: ['@module:sourceCuts', 'dovetail', 'splice', 'pairs'],
    notes: [S.note('SYLLABLES-001', 'Documentation. The manual describes cuttimes as start–end pairs; CDP reads a list of times: the start of each syllable and the end of the last one (its usage text says so). N times give N − 1 syllables (with -p, pairs of syllables).'),
      S.note('SFEDIT-004', 'The outputs are numbered from 1. The page keeps the times in seconds and writes the file in the unit of the mode.')]
  });
})();
