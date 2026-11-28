// DISTORT FILTER · definition for cdp-lib
// CDP: distort filter 1-2 infile outfile freq        [-sskipcycles]
//      distort filter 3   infile outfile freq1 freq2 [-sskipcycles]
// Ranges from the CDP8 source (cdp2k/tklib1.c; cdp2k/parstruct.c: mode 1 "D0", mode 2 "0D", mode 3 "DD") and checked with cdp-wasm 0.7.0.
(function () {
  const D = window.DISTORT_COMMON, nyq = (_d, r) => r / 2;
  const frq = (id, native, desc, init, modes) => ({id, native, type: 'curve', desc, unit: 'Hz', range: [10, nyq], rangeText: '10 Hz to nyquist', init, modes, view: [10, 5000]});
  CDP.process({
    key: 'distortfilter', ...DISTORT_CMD('distort', 'filter'), title: 'DISTORT FILTER', processId: 'cdp.distort.filter',
    paths: D.paths('FILTER', 'distort filter'), manual: 'distortfilter', dataPanel: true, timeline: D.timeline,
    intro: 'Wavecycles whose frequency (1 ÷ wavecycle length) lies outside the band are left out, so the output is shorter than the source. It is a filter on the wavecycle lengths, not on the spectrum.',
    modes: [{label: 'Omit wavecycles below freq'}, {label: 'Omit wavecycles above freq'}, {label: 'Omit wavecycles below freq1 and above freq2'}],
    params: [
      frq('freq', 'freq', 'Frequency limit', 200, [1, 2]),
      frq('freq1', 'freq1', 'Lower frequency limit', 200, [3]),
      frq('freq2', 'freq2', 'Upper frequency limit', 2000, [3]),
      D.skip()
    ],
    groups: {musical: {'Band': ['freq1', 'freq2']}},
    argv: ['freq', 'freq1', 'freq2', 'skip'],
    curveCheck: ({values, ctx}) => {
      if (ctx.mode !== 3) return '';
      const a = values('freq1'), b = values('freq2');
      return Math.max(...a) >= Math.min(...b) ? 'freq1 must stay below freq2 (DISTORT-005).' : '';
    },
    sourceCheck: D.mono,
    notes: [
      {id: 'DISTORT-005', text: 'Mode 3. CDP requires freq1 below freq2 at every time (“timevarying freq1, freq2 may not cross each other, nor be equal”). The page checks the highest point of the freq1 curve against the lowest point of the freq2 curve, which is stricter than CDP where the curves do not overlap in time.'}
    ]
  });
})();
