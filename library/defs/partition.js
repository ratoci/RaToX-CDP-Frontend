// PARTITION · definition for cdp-lib
// CDP: partition partition 1 infile outnam outcnt groupcnt
//      partition partition 2 infile outnam outcnt dur [-rrand] [-ssplice]
// Ranges (standnew/partition.c, "ii" / "id"): outcnt 2–256 (8); groupcnt 1–1024 (1); dur 0.01 s–source duration (0.1);
// -r 0–1 (0); -s 0–50 ms (3). Mono input. Outputs <outnam>0, <outnam>1 …
(function () {
  const S = window.SFEDIT_COMMON;
  CDP.process({
    key: 'partition', ...SFEDIT_CMD('partition', 'partition'), title: 'PARTITION', processId: 'cdp.partition.partition',
    paths: S.paths('PARTITION', 'partition partition'), manual: 'partition',
    outputPath: () => '/out', outPattern: '^out\\d+\\.wav$',
    intro: 'Cuts the whole of a mono sound into successive blocks and deals them in turn to outcnt output files. Each block keeps its original time; the gaps are silent, so the outputs mixed together give back the source.',
    modes: [{label: 'Blocks of groupcnt wavesets'}, {label: 'Blocks of dur seconds'}],
    params: [{id: 'outcnt', native: 'outcnt', type: 'integer', desc: 'Number of output files', range: [2, 256], rangeText: '2–256', init: 3},
      {id: 'groupcnt', native: 'groupcnt', type: 'integer', desc: 'Wavesets per block', range: [1, 1024], rangeText: '1–1024', init: 4, modes: [1]},
      {id: 'dur', native: 'dur', type: 'number', desc: 'Block length', unit: 's', range: [.01, d => d], rangeText: '0.01 s to source duration; CDP shortens it so that every file gets a block', init: .1, modes: [2]},
      {id: 'rand', native: 'rand', flag: '-r', type: 'number', desc: 'Randomisation of the block lengths', range: [0, 1], rangeText: '0–1', init: 0, modes: [2], omitWhen: s => s.rand === 0},
      {id: 'splice', common: 'splice', native: 'splice', flag: '-s', type: 'number', desc: 'Splice length', unit: 'ms', range: [0, 50], rangeText: '0–50 ms', note: 'CDP default 3', init: 3, modes: [2], omitWhen: s => s.splice === 3}],
    modules: [{use: 'numberedWavs', label: 'Output file'}],
    argv: m => m === 1 ? ['outcnt', 'groupcnt'] : ['outcnt', 'dur', 'rand', 'splice'],
    sourceCheck: S.mono,
    notes: [S.note('PARTITION-001', 'Documentation. The manual names the mode 2 parameter groupcnt and writes the option as “rd rand”; CDP reads dur and -r. The outputs are numbered from 0 (out0.wav …).')]
  });
})();
