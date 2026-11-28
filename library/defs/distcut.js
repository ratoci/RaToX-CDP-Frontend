// DISTCUT · definition for cdp-lib
// CDP: distcut distcut 1 infile generic_outfilename cyclecnt exp [-climit]
//      distcut distcut 2 infile generic_outfilename cyclecnt cyclestep exp [-climit]
// Ranges from the CDP8 source (dev/standnew/distcut.c: mode 1 "I0D", mode 2 "IID", option -c "d" 0–96) and checked with cdp-wasm 0.7.0.
// CDP writes out0.wav, out1.wav … from the generic name; the page lists them (Result file set).
(function () {
  const D = window.DISTORT_COMMON;
  CDP.process({
    key: 'distcut', ...DISTORT_CMD('distcut', 'distcut'), title: 'DISTCUT', processId: 'cdp.distcut.distcut',
    paths: D.paths('DISTCUT', 'distcut distcut'), manual: 'distcut', dataPanel: true, timeline: D.timeline,
    outputPath: () => '/out', outPattern: '^out\\d+\\.wav$',
    intro: 'Cuts the source into elements of cyclecnt wavesets, each with a falling envelope, and writes each element as its own file. In mode 1 the elements follow one another; in mode 2 a new element starts every cyclestep wavesets, so elements can overlap or leave gaps.',
    modes: [{label: 'Abutted elements'}, {label: 'Elements every cyclestep wavesets'}],
    params: [
      D.count('cyclecnt', 'cyclecnt', 'Wavesets per element', 1, 1000, 64, {view: [1, 256]}),
      D.count('step', 'cyclestep', 'Wavesets from one element start to the next', 1, 1000, 32, {view: [1, 256], modes: [2]}),
      {id: 'exp', native: 'exp', type: 'curve', desc: 'Decay shape', range: [.02, 50], rangeText: '0.02–50, 1 = linear, > 1 faster decay', init: 1, view: [.02, 4]},
      {id: 'limit', native: 'limit', flag: '-c', type: 'number', desc: 'Quietest element kept', unit: 'dB below full scale', range: [0, 96], rangeText: '0–96 (70 = −70 dB)', note: 'CDP default 40', init: 40, omitWhen: s => s.limit === 40}
    ],
    modules: [{use: 'numberedWavs', label: 'Element'}],
    argv: ['cyclecnt', 'step', 'exp', 'limit'],
    sourceCheck: D.mono,
    notes: [
      {id: 'DISTORT-022', text: 'Engine bug, mode 2. When it measures the elements, distcut.c (around line 1355) uses waveset_group_start both as a sample position and as a waveset number, and sums waveset_len[j] instead of waveset_len[jj]. With a larger cyclestep the sample position passes the number of wavesets at once, no element is found, and CDP writes one empty file (the page reports “zero audio frames”). With the 2 s test file this happens at cyclestep 55 or more. When it renders, each element is cyclecnt times the length of one waveset, not the sum of cyclecnt wavesets. Mode 1 is not affected.'},
      {id: 'DISTORT-015', text: 'Outputs. CDP adds a number and .wav to the generic output name and writes one file per element, starting at 0 (out0.wav, out1.wav …). Elements quieter than the limit are not written. The page lists all files; the Result player plays the chosen one.'}
    ]
  });
})();
