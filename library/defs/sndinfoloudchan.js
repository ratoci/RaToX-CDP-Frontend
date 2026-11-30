// SNDINFO LOUDCHAN · definition for cdp-lib
// CDP: sndinfo loudchan infile. Stereo input. CDP prints the loudest channel.
(function () {
  const N = window.SNDINFO_COMMON;
  CDP.process({
    key: 'sndinfoloudchan', ...SNDINFO_CMD('sndinfo', 'loudchan'), title: 'SNDINFO LOUDCHAN', processId: 'cdp.sndinfo.loudchan',
    paths: N.paths('LOUDCHAN', 'sndinfo loudchan'), manual: 'sndinfoloudchan', textResult: true, renderLabel: 'Find the loudest channel',
    params: [],
    intro: 'Reports which channel of a stereo sound holds the highest peak.',
    modules: N.printed('loudchan.txt', t => { const c = N.grab(/LOUDEST CHANNEL is (\d+)/i, t); return c ? 'loudest channel ' + c : ''; }),
    argv: ['@out'], outputPath: () => '',
    sourceCheck: N.stereo
  });
})();
