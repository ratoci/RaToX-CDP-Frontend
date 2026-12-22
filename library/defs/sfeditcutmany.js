// SFEDIT CUTMANY · definition for cdp-lib
// CDP: sfedit cutmany mode infile outfile cuttimes splicelen
// Modes: 1 seconds, 2 sample count, 3 grouped-sample count (the times in cuttimes). cuttimes: one start–end pair per
// segment (MANYCUTS). splicelen 0–5000 ms, required (cdp2k/tklib1.c, EDIT_CUTMANY). Outputs: <outfile>1, <outfile>2 …
(function () {
  const S = window.SFEDIT_COMMON;
  CDP.process({
    key: 'sfeditcutmany', ...SFEDIT_CMD('sfedit', 'cutmany'), title: 'SFEDIT CUTMANY', processId: 'cdp.sfedit.cutmany',
    paths: S.paths('CUTMANY', 'sfedit cutmany'), manual: 'sfeditcutmany', output: '-f', dataPanel: true,
    intro: 'Cuts several segments from the source in one pass, each into its own file.',
    modes: S.UNIT_MODES,
    params: [{id: 'splice', common: 'splice', native: 'splicelen', type: 'number', desc: 'Splice window', unit: 'ms', range: [0, 5000], rangeText: '0–5000 ms', init: 15}],
    modules: [{use: 'sourceRegions', file: '/cuts.txt', label: 'Segments to keep (cuttimes)', unit: S.unit, init: '0.1 0.4\n0.8 1.3'},
      {use: 'numberedWavs', label: 'Segment'}],
    outputPath: () => '-f/out', outPattern: '^out\\d+\\.wav$',
    argv: ['@module:sourceRegions', 'splice'],
    notes: [S.note('SFEDIT-004', 'The outputs are numbered from 1 (out1.wav, out2.wav …). The page keeps the segment times in seconds and writes the cuttimes file in the unit of the mode.')]
  });
})();
