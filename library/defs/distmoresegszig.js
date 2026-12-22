// DISTMORE SEGSZIG · definition for cdp-lib
// CDP: distmore segszig 1 infile outfile marklist repets [-sshrinkto] [-pprop] [-l]
//      distmore segszig 2 infile outfile          repets [-sshrinkto] [-pprop] [-l]
//      distmore segszig 3 infile outfile          repets dur [-sshrinkto] [-pprop]
// Ranges from the CDP8 source (dev/standnew/distmore.c: mode 1 "I0", mode 2 "i0", mode 3 "id"; options -s "d" 0–1000 ms, -p mode 1 "D", modes 2–3 "d", 0.2–1; flag -l) and checked with cdp-wasm 0.7.0.
(function () {
  const D = window.DISTORT_COMMON;
  CDP.process({
    key: 'distmoresegszig', ...DISTORT_CMD('distmore', 'segszig'), title: 'DISTMORE SEGSZIG', processId: 'cdp.distmore.segszig',
    paths: D.paths('DISTMORE SEGSZIG', 'distmore segszig'), manual: 'distmoresegszig', dataPanel: true, timeline: D.timeline,
    intro: 'Plays back and forth (zigzags) repets times: across each Tail segment while the sound plays (mode 1), or across the whole file (modes 2 and 3; mode 3 to a set duration). The zigzags can shrink towards a minimum size.',
    modes: [{label: 'Zigzag across Tail segments'}, {label: 'Zigzag across the whole file'}, {label: 'Zigzag across the whole file, to a duration'}],
    params: [
      D.count('repetsCurve', 'repets', 'Number of zigzags', 1, 64, 3, {modes: [1], view: [1, 16]}),
      {id: 'repets', native: 'repets', type: 'integer', desc: 'Number of zigzags', range: [1, 64], init: 3, modes: [2, 3]},
      {id: 'dur', common: 'duration', native: 'dur', type: 'number', desc: 'Output duration', unit: 's', range: [d => 2 * d, d => 64 * d], rangeText: '2 to 64 × the source duration', init: 6, modes: [3]},
      {id: 'shrink', native: 'shrinkto', flag: '-s', type: 'number', desc: 'Smallest zigzag', unit: 'ms', range: [0, 1000], rangeText: '0 = no shrinking, otherwise 31 ms upwards', init: 0, omitWhen: s => s.shrink === 0},
      {id: 'propCurve', native: 'prop', flag: '-p', type: 'curve', desc: 'Proportion of each Tail used', range: [.2, 1], rangeText: '0.2–1', note: 'CDP default 1 = all', init: 1, modes: [1]},
      {id: 'prop', native: 'prop', flag: '-p', type: 'number', desc: 'Proportion of the file used', range: [.2, 1], rangeText: '0.2–1', note: 'CDP default 1 = all', init: 1, modes: [2, 3], omitWhen: s => s.prop === 1},
      {id: 'log', flag: '-l', type: 'switch', desc: 'Shrink zigzags logarithmically', states: ['linear', 'logarithmic']}
    ],
    modules: [{use: 'sourceCuts', modes: [1], file: '/marks.txt', gap: .001, label: 'Marks (marklist: times in the source, alternately Head and Tail; the first mark starts a Head)'}],
    argv: m => m === 1 ? ['@module:sourceCuts', 'repetsCurve', 'shrink', 'propCurve', 'log'] : ['repets', ...(m === 3 ? ['dur'] : []), 'shrink', 'prop', 'log'],
    check: s => s.shrink > 0 && s.shrink < 31 ? 'Smallest zigzag must be 0 (off) or at least 31 ms.' : '',
    sourceCheck: D.mono,
    notes: [
      {id: 'DISTORT-017', text: 'Documentation. The usage text says shrinkto is “Range 31 upwards” when it is not 0; the parameter range is 0 to 1000 ms and the engine then refuses 1 to 30 ms (“MINIMUM ZIG SIZE CANNOT BE LESS THAN 31 IF IT IS NOT ZERO”, distmore.c), so the page asks for 0 or at least 31 ms. Marked segments must be longer than 30 ms (two 15 ms splices). The usage line of mode 3 leaves out -l; the engine accepts it in all three modes. prop may vary over time only in mode 1.'}
    ]
  });
})();
