// SNDINFO DIFF · definition for cdp-lib
// CDP: sndinfo diff infile1 infile2 [-tthreshold] [-ncnt] [-l] [-c]
// Ranges (cdp2k/tklib1.c, INFO_DIFF): threshold 0–1 for sounds (0); cnt 1–1000 (1). CDP prints the result.
(function () {
  const N = window.SNDINFO_COMMON;
  CDP.process({
    key: 'sndinfodiff', ...SNDINFO_CMD('sndinfo', 'diff'), title: 'SNDINFO DIFF', processId: 'cdp.sndinfo.diff',
    paths: N.paths('DIFF', 'sndinfo diff'), manual: 'sndinfodiff', textResult: true, renderLabel: 'Compare the sounds',
    intro: 'Compares two sounds sample by sample and reports where they differ: for example to check whether a copy is the same as the original.',
    params: [{id: 'thresh', native: 'threshold', flag: '-t', type: 'number', desc: 'Largest difference not counted', range: [0, 1], rangeText: '0–1', init: 0, omitWhen: s => s.thresh === 0},
      {id: 'cnt', native: 'cnt', flag: '-n', type: 'integer', desc: 'Number of differences reported before CDP stops', range: [1, 1000], rangeText: '1–1000', note: 'CDP default 1', init: 1, omitWhen: s => s.cnt === 1},
      {id: 'len', flag: '-l', type: 'switch', desc: 'Continue when the lengths differ (-l)'},
      {id: 'chans', flag: '-c', type: 'switch', desc: 'Continue when the channel counts differ (-c)'}],
    modules: [{use: 'labelledSources', roles: ['First sound (infile1)', 'Sound to compare (infile2)'], swap: true, title: 'Sounds to compare'},
      ...N.printed('diff.txt', t => /Badmatch/i.test(t) ? 'the sounds differ' : '')],
    argv: ['@out', 'thresh', 'cnt', 'len', 'chans'], outputPath: () => '',
    notes: [N.note('DIFF-001', 'CDP also compares analysis, pitch, envelope and formant files; this page compares sounds. Without -l, sounds of different lengths are reported and not compared.')]
  });
})();
