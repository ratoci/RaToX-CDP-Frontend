// DISTMORE SEGSBKWD · definition for cdp-lib
// CDP: distmore segsbkwd 1-9 infile outfile marklist
// Ranges from the CDP8 source (dev/standnew/distmore.c: marklist only) and checked with cdp-wasm 0.7.0.
(function () {
  const D = window.DISTORT_COMMON;
  CDP.process({
    key: 'distmoresegsbkwd', ...DISTORT_CMD('distmore', 'segsbkwd'), title: 'DISTMORE SEGSBKWD', processId: 'cdp.distmore.segsbkwd',
    paths: D.paths('DISTMORE SEGSBKWD', 'distmore segsbkwd'), manual: 'distmoresegsbkwd', dataPanel: true,
    intro: 'The marks divide the source into Heads and Tails. The chosen segments, or sets of segments, are played backwards in place.',
    modes: ['Tails', 'Heads', 'Head+Tail pairs', 'Head & Tail+Head+Tail set', 'Head+Tail+Head+Tail set', 'Head & Tail+Head+Tail+Head+Tail set',
      'Head+Tail+Head+Tail+Head+Tail set', 'Head & Tail+Head+Tail+Head+Tail+Head+Tail set', 'Head+Tail+Head+Tail+Head+Tail+Head+Tail set'].map(s => ({label: 'Reverse ' + s})),
    params: [],
    modules: [{use: 'sourceCuts', modes: [1, 2, 3, 4, 5, 6, 7, 8, 9], file: '/marks.txt', gap: .001, label: 'Marks (marklist: times in the source, alternately Head and Tail; the first mark starts a Head)'}],
    argv: ['@module:sourceCuts'],
    sourceCheck: D.mono
  });
})();
