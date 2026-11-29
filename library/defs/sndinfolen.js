// SNDINFO LEN · definition for cdp-lib
// CDP: sndinfo len infile. CDP prints the file type, duration and sample count.
(function () {
  const N = window.SNDINFO_COMMON;
  CDP.process({
    key: 'sndinfolen', ...SNDINFO_CMD('sndinfo', 'len'), title: 'SNDINFO LEN', processId: 'cdp.sndinfo.len',
    paths: N.paths('LEN', 'sndinfo len'), manual: 'sndinfolen', textResult: true, renderLabel: 'Show the duration',
    params: [],
    intro: 'Reports the duration of a sound in seconds and samples.',
    modules: N.printed('len.txt', t => N.grab(/DURATION:\s*([\d.]+ secs)/i, t)),
    argv: ['@out'], outputPath: () => ''
  });
})();
