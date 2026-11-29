// DISTORT AVERAGE · definition for cdp-lib
// CDP: distort average infile outfile cyclecnt [-mmaxwavelen] [-sskipcycles]
// Ranges from the CDP8 source (cdp2k/tklib1.c, cdp2k/parstruct.c: cyclecnt "I", -m "d", -s "i") and checked with cdp-wasm 0.7.0.
(function () {
  const D = window.DISTORT_COMMON;
  CDP.process({
    key: 'distortaverage', ...DISTORT_CMD('distort', 'average'), title: 'DISTORT AVERAGE', processId: 'cdp.distort.average',
    paths: D.paths('AVERAGE', 'distort average'), manual: 'distortaverage', dataPanel: true, timeline: D.timeline,
    intro: 'Each group of wavecycles is replaced by copies of one averaged wavecycle: CDP resamples every wavecycle of the group to the length of the group’s average wavecycle and averages their shapes. Larger groups smooth the waveform more and give a buzzier, more regular sound.',
    params: [
      D.count('cyclecnt', 'cyclecnt', 'Wavecycles averaged together', 2, 32767, 4),
      {id: 'maxlen', native: 'maxwavelen', flag: '-m', type: 'number', desc: 'Longest wavecycle accepted', unit: 's', range: [(_d, r) => 16 / r, 1],
        rangeText: '8 samples ÷ nyquist to 1 s', note: 'CDP default 0.5 s', init: .5, omitWhen: s => s.maxlen === .5},
      D.skip()
    ],
    argv: ['cyclecnt', 'maxlen', 'skip'],
    sourceCheck: D.mono,
    notes: [
      {id: 'DISTORT-001', text: 'Documentation. The usage text gives cyclecnt as “> 1”; the engine range is 2 to 32767. maxwavelen must lie between 8 samples ÷ nyquist and 1 s (the manual gives no range).'}
    ]
  });
})();
