// SNDINFO TIMEDIFF · definition for cdp-lib
// CDP: sndinfo timediff infile1 infile2. CDP prints the difference in duration.
(function () {
  const N = window.SNDINFO_COMMON;
  CDP.process({
    key: 'sndinfotimediff', ...SNDINFO_CMD('sndinfo', 'timediff'), title: 'SNDINFO TIMEDIFF', processId: 'cdp.sndinfo.timediff',
    paths: N.paths('TIMEDIFF', 'sndinfo timediff'), manual: 'sndinfotimediff', textResult: true, renderLabel: 'Compare the durations',
    params: [],
    intro: 'Reports the difference in duration between two sounds.',
    modules: [{use: 'labelledSources', roles: ['First sound (infile1)', 'Second sound (infile2)'], swap: true, title: 'Sounds to compare'},
      ...N.printed('timediff.txt', t => N.grab(/DIFFERENCE IS ([\d.]+ secs)/i, t))],
    argv: ['@out'], outputPath: () => ''
  });
})();
