// DISTORTT · definition for cdp-lib
// CDP: distortt repeat infile outfile gpcnt rpt offset dur [-t]
// Ranges from the CDP8 source (dev/science/distortt.c: "iidd"; gpcnt 1–256, rpt 2–16, offset 0 to source length in ms,
// dur source duration to 100 × source duration) and checked with cdp-wasm 0.7.0.
(function () {
  const D = window.DISTORT_COMMON;
  CDP.process({
    key: 'distortt', ...DISTORT_CMD('distortt', 'repeat'), title: 'DISTORTT', processId: 'cdp.distortt.repeat',
    paths: D.paths('DISTORTT', 'distortt repeat'), manual: 'distortt',
    intro: 'After the offset, each group of gpcnt wavesets is repeated rpt times until the output reaches dur (or the wavesets run out). The offset is kept at the start of the output. With -t wavesets are skipped so the output stays close to the source length.',
    params: [
      {id: 'gpcnt', native: 'gpcnt', type: 'integer', desc: 'Wavesets per group', range: [1, 256], init: 2},
      {id: 'rpt', native: 'rpt', type: 'integer', desc: 'Repetitions of each group', range: [2, 16], init: 3},
      {id: 'offset', native: 'offset', type: 'number', desc: 'Time skipped before the process', unit: 'ms', range: [0, d => d * 1000], rangeText: '0 to the source length in ms', note: 'kept at the start of the output', init: 15},
      {id: 'dur', common: 'duration', native: 'dur', type: 'number', desc: 'Output duration', unit: 's', range: [d => d, d => d * 100], rangeText: 'source duration to 100 × source duration', init: 4},
      {id: 'tele', flag: '-t', type: 'switch', desc: 'Telescope: skip wavesets so the output stays close to the source length'}
    ],
    argv: ['gpcnt', 'rpt', 'offset', 'dur', 'tele'],
    sourceCheck: D.mono,
    notes: [
      {id: 'DISTORT-014', text: 'Documentation. The usage text gives no ranges. Engine ranges: gpcnt 1–256, rpt 2–16, offset 0 to the source length (ms, default 15), dur from the source duration to 100 times the source duration (distortt.c).'}
    ]
  });
})();
