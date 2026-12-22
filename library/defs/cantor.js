// CANTOR SET · definition for cdp-lib
// CDP: cantor set 1-2 infile outfile holesize holedig depth-trig splicelen maxdur [-e]
//      cantor set 3   infile outfile holelev holedig layercnt layerdec maxdur
// The mode comes before infile (the usage text CDP prints puts it after outfile: CANTOR-001).
// Ranges (new/cantor.c): mode 1 holesize 0–99 % (0.333); mode 2 holesize 0–source duration/3; holedig 0.001–1 (0.1);
// depth-trig 0.001–1 (0.5); splicelen 3–50 ms (5). Mode 3 ("diidd"): holelev 0–0.99 (0); holedig 2–256 (8); layercnt 1–100 (4);
// layerdec 0.01–1 (0.5). maxdur 2 × source duration to 32767 s (60). Mono input. Outputs <outfile>0, <outfile>1 …
(function () {
  const S = window.SFEDIT_COMMON;
  CDP.process({
    key: 'cantor', ...SFEDIT_CMD('cantor', 'set'), title: 'CANTOR SET', processId: 'cdp.cantor.set',
    paths: S.paths('CANTOR', 'cantor set'), manual: 'cantor',
    outputPath: () => '/out.wav', outPattern: '^out\\d+\\.wav$',
    intro: 'Cuts a hole in the middle third of a mono sound, gradually, then holes in the middle thirds of the remaining parts, and so on. Each stage is written as its own file until maxdur is reached. Mode 3 uses layered vibrato envelopes instead of cuts.',
    modes: [{label: 'Hole size as a percentage'}, {label: 'Hole size as a duration'}, {label: 'Layered vibrato envelopes'}],
    params: [
      {id: 'holepc', native: 'holesize', type: 'number', desc: 'Hole size, share of the current segment', unit: '%', range: [0, 99], rangeText: '0–99 %', init: 33, modes: [1]},
      {id: 'holedur', native: 'holesize', type: 'number', desc: 'Hole size', unit: 's', range: [0, d => d / 3], rangeText: '0 to a third of the source duration', init: d => Math.round(d / 9 * 1000) / 1000, modes: [2]},
      {id: 'holedig', native: 'holedig', type: 'number', desc: 'Depth of each cut', range: [.001, 1], rangeText: '0.001–1', init: .1, modes: [1, 2]},
      {id: 'trig', native: 'depth-trig', type: 'number', desc: 'Hole depth that starts the next holes', range: [.001, 1], rangeText: '0.001–1', init: .5, modes: [1, 2]},
      {id: 'splice', common: 'splice', native: 'splicelen', type: 'number', desc: 'Splice length', unit: 'ms', range: [3, 50], rangeText: '3–50 ms', init: 5, modes: [1, 2]},
      {id: 'holelev', native: 'holelev', type: 'number', desc: 'Level at the bottom of the holes', range: [0, .99], rangeText: '0–0.99', init: 0, modes: [3]},
      {id: 'repets', native: 'holedig', type: 'integer', desc: 'Repetitions before full depth', range: [2, 256], rangeText: '2–256', init: 8, modes: [3]},
      {id: 'layercnt', native: 'layercnt', type: 'integer', desc: 'Number of vibrato layers', range: [1, 100], rangeText: '1–100', init: 4, modes: [3]},
      {id: 'layerdec', native: 'layerdec', type: 'number', desc: 'Depth of each layer against the one before', range: [.01, 1], rangeText: '0.01–1', init: .5, modes: [3]},
      {id: 'maxdur', native: 'maxdur', type: 'number', desc: 'Total length of all outputs', unit: 's', range: [d => 2 * d, 32767], rangeText: '2 × source duration to 32767 s; CDP default 60', init: d => Math.ceil(4 * d)},
      {id: 'extend', flag: '-e', type: 'switch', desc: 'Extend the sound beyond the splice limits (-e)', modes: [1, 2]}],
    modules: [{use: 'numberedWavs', label: 'Stage'}],
    argv: m => m === 3 ? ['holelev', 'repets', 'layercnt', 'layerdec', 'maxdur'] : [m === 1 ? 'holepc' : 'holedur', 'holedig', 'trig', 'splice', 'maxdur', 'extend'],
    sourceCheck: S.mono,
    notes: [S.note('CANTOR-001', 'Documentation. The usage text CDP prints puts the mode after outfile; CDP reads it before infile, as the manual says.'),
      S.note('CANTOR-002', 'Outputs. Each stage is a file the length of the source, numbered from 0 (out0.wav …); maxdur ÷ source duration gives the number of files.')]
  });
})();
