// SNDINFO ZCROSS · definition for cdp-lib
// CDP: sndinfo zcross infile [-sstarttime] [-eendtime]
// Ranges (cdp2k/tklib1.c, ZCROSS_RATIO): start, end 0–source duration (0, duration). The manual shows them as required
// parameters; CDP reads flags (ZCROSS-001).
(function () {
  const N = window.SNDINFO_COMMON;
  CDP.process({
    key: 'sndinfozcross', ...SNDINFO_CMD('sndinfo', 'zcross'), title: 'SNDINFO ZCROSS', processId: 'cdp.sndinfo.zcross',
    paths: N.paths('ZCROSS', 'sndinfo zcross'), manual: 'sndinfozcross', textResult: true, renderLabel: 'Count the zero crossings',
    intro: 'Reports the proportion of samples at which the signal crosses zero, between two times. High values suggest noise, low values a low or pure tone.',
    params: [{id: 'start', native: 'starttime', flag: '-s', type: 'number', desc: 'Start', unit: 's', range: [0, d => d], rangeText: '0 to source duration', init: 0, note: 'always written (ZCROSS-002)'},
      {id: 'end', native: 'endtime', flag: '-e', type: 'number', desc: 'End', unit: 's', range: [0, d => d], rangeText: '0 to source duration', init: d => d, omitWhen: (s, c) => c.source && Math.abs(s.end - c.source.d) < 1e-9}],
    markers: [N.timeMarker('start', 'Start'), N.timeMarker('end', 'End')],
    modules: N.printed('zcross.txt', t => { const v = N.grab(/zero-crossings = ([\d.]+)/i, t); return v ? 'proportion ' + v : ''; }),
    argv: ['@out', 'start', 'end'], outputPath: () => '',
    check: s => s.end > s.start ? '' : 'The end must be after the start.',
    notes: [N.note('ZCROSS-001', 'Documentation. The manual gives starttime and endtime as required parameters; CDP reads them as the options -s and -e (its usage text says so). The manual also says “stereo”; CDP accepts any channel count.'),
      N.note('ZCROSS-002', 'Engine. With neither -s nor -e CDP stops with “Insufficient parameters on command line”, although both are options. The page always writes -s.')]
  });
})();
