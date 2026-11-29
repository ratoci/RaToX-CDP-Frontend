// SNDINFO MAXSAMP · definition for cdp-lib
// CDP: sndinfo maxsamp infile [-f]. CDP prints the peak value, its position, its repetitions and the possible gain.
(function () {
  const N = window.SNDINFO_COMMON;
  CDP.process({
    key: 'sndinfomaxsamp', ...SNDINFO_CMD('sndinfo', 'maxsamp'), title: 'SNDINFO MAXSAMP', processId: 'cdp.sndinfo.maxsamp',
    paths: N.paths('MAXSAMP', 'sndinfo maxsamp'), manual: 'sndinfomaxsamp', textResult: true, renderLabel: 'Find the peak',
    intro: 'Finds the largest sample in a sound and reports its value, time and how much gain would bring it to full level.',
    params: [{id: 'force', flag: '-f', type: 'switch', desc: 'Scan the file even if its header holds a peak value (-f)'}],
    modules: N.printed('maxsamp.txt', t => { const v = N.grab(/maximum abs value:\.*\s*([\d.]+)/i, t), at = N.grab(/time:\s*\.*\s*([\d.]+)/i, t); return v ? 'peak ' + v + (at ? ' at ' + at + ' s' : '') : ''; }),
    argv: ['@out', 'force'], outputPath: () => '',
    notes: [N.note('MAXSAMP-001', 'Without -f CDP takes the peak from the file header when it has one (a PEAK chunk); files written by the pages have none, so the result is the same.')]
  });
})();
