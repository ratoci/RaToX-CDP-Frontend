// DISTSHIFT · definition for cdp-lib
// CDP: distshift distshift 1 infile outfile grpcnt shift
//      distshift distshift 2 infile outfile grpcnt
// Ranges from the CDP8 source (dev/standnew/distshift.c: mode 1 "ii", mode 2 "i0", 1 to 32767) and checked with cdp-wasm 0.7.0.
(function () {
  const D = window.DISTORT_COMMON;
  CDP.process({
    key: 'distshift', ...DISTORT_CMD('distshift', 'distshift'), title: 'DISTSHIFT', processId: 'cdp.distshift.distshift',
    paths: D.paths('DISTSHIFT', 'distshift distshift'), manual: 'distshift',
    intro: 'Works on half-wavecycles. Mode 1 moves every other group forward by shift groups, wrapping round to the start of the sound. Mode 2 swaps each pair of neighbouring groups.',
    modes: [{label: 'Shift alternate groups forward'}, {label: 'Swap alternate groups'}],
    params: [
      {id: 'grpcnt', native: 'grpcnt', type: 'integer', desc: 'Group size', range: [1, 32767], rangeText: '1 = one half-wavecycle, 2 = one wavecycle and a half, 3 = two and a half …', init: 1},
      {id: 'shift', native: 'shift', type: 'integer', desc: 'Groups to move forward', range: [1, 32767], init: 1, modes: [1]}
    ],
    argv: ['grpcnt', 'shift'],
    sourceCheck: D.mono
  });
})();
