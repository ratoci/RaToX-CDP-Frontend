// SNDINFO SUMLEN · definition for cdp-lib
// CDP: sndinfo sumlen infile infile2 [infile3 ...] [-ssplicelen]
// Range (cdp2k/tklib1.c, INFO_TIMESUM): splicelen 0–2000 ms (15). CDP subtracts one splice for each join.
(function () {
  const N = window.SNDINFO_COMMON;
  CDP.process({
    key: 'sndinfosumlen', ...SNDINFO_CMD('sndinfo', 'sumlen'), title: 'SNDINFO SUMLEN', processId: 'cdp.sndinfo.sumlen',
    paths: N.paths('SUMLEN', 'sndinfo sumlen'), manual: 'sndinfosumlen', textResult: true, renderLabel: 'Sum the durations',
    intro: 'Adds the durations of several sounds, less one splice length for each join: the length they would have if joined with SFEDIT JOIN.',
    params: [{id: 'splice', common: 'splice', native: 'splicelen', flag: '-s', type: 'number', desc: 'Splice length at each join', unit: 'ms', range: [0, 2000], rangeText: '0–2000 ms', note: 'CDP default 15', init: 15, omitWhen: s => s.splice === 15}],
    modules: [N.list('Sounds to sum', 2), ...N.printed('sumlen.txt', t => N.grab(/TOTAL TIME ([\d.]+ secs)/i, t))],
    argv: ['@out', 'splice'], outputPath: () => '',
    notes: [N.note('SUMLEN-001', 'The sounds must have the same sample rate and channel count.')]
  });
})();
