// SNDINFO SMPTIME · definition for cdp-lib
// CDP: sndinfo smptime infile samplecnt [-g]
// Range (cdp2k/tklib1.c, INFO_SAMPTOTIME): samplecnt 0 to the sample count of the file (0).
(function () {
  const N = window.SNDINFO_COMMON;
  CDP.process({
    key: 'sndinfosmptime', ...SNDINFO_CMD('sndinfo', 'smptime'), title: 'SNDINFO SMPTIME', processId: 'cdp.sndinfo.smptime',
    paths: N.paths('SMPTIME', 'sndinfo smptime'), manual: 'sndinfosmptime', textResult: true, renderLabel: 'Convert to time',
    intro: 'Converts a sample count in the sound to a time in seconds. With -g the count is of grouped samples (one per channel, frames).',
    params: [{id: 'count', native: 'samplecnt', type: 'integer', desc: 'Sample count', range: [0, (d, r, ch) => Math.round(d * r) * (ch || 1)], rangeText: '0 to the sample count of the file (all channels)', init: 44100},
      {id: 'grouped', flag: '-g', type: 'switch', desc: 'Count grouped samples (frames) (-g)'}],
    modules: N.printed('smptime.txt', t => N.grab(/TIME ([\d.]+ secs)/i, t)),
    argv: ['@out', 'count', 'grouped'], outputPath: () => '',
    notes: [N.note('SMPTIME-001', 'The range check uses the sample count of all channels, also with -g; a grouped count above the frame count is accepted and gives a time past the end.')]
  });
})();
