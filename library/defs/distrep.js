// DISTREP · definition for cdp-lib
// CDP: distrep distrep 1-2 infile outfile multiplier cyclecnt [-kskipcycles] [-ssplicelen]
// Ranges from the CDP8 source (dev/standnew/distrep.c: "II", options -k "i", -s "d" 0 to 50 ms, default 15) and checked with cdp-wasm 0.7.0.
(function () {
  const D = window.DISTORT_COMMON;
  CDP.process({
    key: 'distrep', ...DISTORT_CMD('distrep', 'distrep'), title: 'DISTREP', processId: 'cdp.distrep.distrep',
    paths: D.paths('DISTREP', 'distrep distrep'), manual: 'distrep', dataPanel: true, timeline: D.timeline,
    intro: 'As DISTORT REPEAT, with short splices between the repeated blocks. Mode 1 stretches the sound; mode 2 skips wavecycles after each repeat so the output keeps the length of the source.',
    modes: [{label: 'Time-stretch by repeating wavecycles'}, {label: 'Repeat wavecycles without time-stretch'}],
    params: [
      D.count('mult', 'multiplier', 'Repeats of each group', 2, 32767, 2),
      D.count('cyclecnt', 'cyclecnt', 'Wavecycles per group', 1, 32767, 1),
      D.skip({flag: '-k'}),
      {id: 'splice', native: 'splicelen', flag: '-s', type: 'number', desc: 'Splice between repeated blocks', unit: 'ms', range: [0, 50], note: 'CDP default 15', init: 15, omitWhen: s => s.splice === 15, common: 'splice'}
    ],
    argv: ['mult', 'cyclecnt', 'skip', 'splice'],
    sourceCheck: D.mono
  });
})();
