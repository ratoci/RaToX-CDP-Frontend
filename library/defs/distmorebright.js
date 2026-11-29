// DISTMORE BRIGHT · definition for cdp-lib
// CDP: distmore bright 1-3 infile outfile marklist [-ssplicelen] [-d]
// Ranges from the CDP8 source (dev/standnew/distmore.c: -s "d" 2–15 ms, default 15; -d flag) and checked with cdp-wasm 0.7.0.
(function () {
  const D = window.DISTORT_COMMON;
  CDP.process({
    key: 'distmorebright', ...DISTORT_CMD('distmore', 'bright'), title: 'DISTMORE BRIGHT', processId: 'cdp.distmore.bright',
    paths: D.paths('DISTMORE BRIGHT', 'distmore bright'), manual: 'distmorebright', dataPanel: true,
    intro: 'The marks divide the source into Heads and Tails (for example consonant onsets and vowels). The segments are reordered by their average zero-crossing rate, from dull to bright (or the reverse with -d).',
    modes: [{label: 'Heads, and Tails cut to Head-sized segments'}, {label: 'Heads and Tails as marked'}, {label: 'Tails only'}],
    params: [
      {id: 'splice', native: 'splicelen', flag: '-s', type: 'number', desc: 'Splice length', unit: 'ms', range: [2, 15], note: 'CDP default 15', init: 15, omitWhen: s => s.splice === 15, common: 'splice'},
      {id: 'dec', flag: '-d', type: 'switch', desc: 'Output in decreasing order of brightness', states: ['increasing', 'decreasing']}
    ],
    modules: [{use: 'sourceCuts', modes: [1, 2, 3], file: '/marks.txt', gap: .001, label: 'Marks (marklist: times in the source, alternately Head and Tail; the first mark starts a Head)'}],
    argv: ['@module:sourceCuts', 'splice', 'dec'],
    sourceCheck: D.mono
  });
})();
