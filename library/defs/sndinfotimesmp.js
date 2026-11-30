// SNDINFO TIMESMP · definition for cdp-lib
// CDP: sndinfo timesmp infile time [-g]
// Range (cdp2k/tklib1.c, INFO_TIMETOSAMP): time 0–source duration (0).
(function () {
  const N = window.SNDINFO_COMMON;
  CDP.process({
    key: 'sndinfotimesmp', ...SNDINFO_CMD('sndinfo', 'timesmp'), title: 'SNDINFO TIMESMP', processId: 'cdp.sndinfo.timesmp',
    paths: N.paths('TIMESMP', 'sndinfo timesmp'), manual: 'sndinfotimesmp', textResult: true, renderLabel: 'Convert to samples',
    intro: 'Converts a time in the sound to a sample count. With -g the count is of grouped samples (frames). Click on the waveform to set the time.',
    params: [{id: 'time', native: 'time', type: 'number', desc: 'Time', unit: 's', range: [0, d => d], rangeText: '0 to source duration', init: 1},
      {id: 'grouped', flag: '-g', type: 'switch', desc: 'Give grouped samples (frames) (-g)'}],
    markers: [N.timeMarker('time', 'Time')],
    modules: N.printed('timesmp.txt', t => { const v = N.grab(/SAMPLE (\d+)/i, t); return v ? 'sample ' + v : ''; }),
    argv: ['@out', 'time', 'grouped'], outputPath: () => ''
  });
})();
