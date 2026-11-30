// GRAIN TIMEWARP · definition for cdp-lib
// CDP: grain timewarp infile outfile timestretch-ratio [-blen] [-lgate] [-hminhole] [-twinsize] [-x]
// ratio "D" (0.001–1000, GR_MIN_TSTRETCH / GR_MAX_TSTRETCH); breakpoint times are source times.
(function () {
  const G = window.GRAIN_COMMON;
  CDP.process({
    key: 'graintimewarp', ...GRAIN_CMD('grain', 'timewarp'), title: 'GRAIN TIMEWARP', processId: 'cdp.grain.timewarp',
    paths: G.paths('TIMEWARP', 'grain timewarp'), manual: 'graintimewarp', dataPanel: true, timeline: G.timeline,
    intro: 'Stretches or shrinks the time between grain onsets without stretching the grains. A gap shorter than 0.032 s is set to 0.032 s.',
    params: [
      {id: 'tstretch', native: 'timestretch-ratio', type: 'curve', desc: 'Time-stretch of the gaps between onsets', range: [.001, 1000], rangeText: '0.001–1000; 2 doubles the time between onsets', init: 2, view: [.25, 4]},
      ...G.flags()],
    modules: [G.map({mark: (i, n, c) => '×' + fmt2(c.curves.valueAt('tstretch', c.module('grainMap').onsets[i]))})],
    argv: ['tstretch', ...G.FLAG_ORDER],
    notes: [...G.NOTES]
  });
  function fmt2(v) { return Number(v.toFixed(2)).toString(); }
})();
