// DISTORT INTERACT · definition for cdp-lib
// CDP: distort interact 1-2 infile1 infile2 outfile
// Two mono sources (bank slots 1 and 2). Checked with cdp-wasm 0.7.0.
(function () {
  const D = window.DISTORT_COMMON;
  CDP.process({
    key: 'distortinteract', ...DISTORT_CMD('distort', 'interact'), title: 'DISTORT INTERACT', processId: 'cdp.distort.interact',
    paths: D.paths('INTERACT', 'distort interact'), manual: 'distortinteract', mono: true, input: 'bank',
    intro: 'Two mono sources. Mode 1 alternates wavecycles from the two files. Mode 2 gives the wavecycles of the second file the lengths of the wavecycles of the first.',
    modes: [{label: 'Interleave wavecycles of the two files'}, {label: 'Impose the wavecycle lengths of file 1 on file 2'}],
    params: [],
    argv: [],
    check: (_s, c) => c.bank.length !== 2 ? 'Load exactly two mono sources (file 1 and file 2).' : '',
    notes: [
      {id: 'DISTORT-007', text: 'The sources are the first two files in the bank, in bank order: infile1 is slot 1 and infile2 slot 2. Both must be mono and share a sample rate.'}
    ]
  });
})();
