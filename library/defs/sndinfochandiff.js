// SNDINFO CHANDIFF · definition for cdp-lib
// CDP: sndinfo chandiff infile [-tthreshold] [-ncnt]
// Ranges (cdp2k/tklib1.c, INFO_CDIFF): threshold 0–1 (0); cnt 1–1000 (1). Stereo input. CDP prints the result.
(function () {
  const N = window.SNDINFO_COMMON;
  CDP.process({
    key: 'sndinfochandiff', ...SNDINFO_CMD('sndinfo', 'chandiff'), title: 'SNDINFO CHANDIFF', processId: 'cdp.sndinfo.chandiff',
    paths: N.paths('CHANDIFF', 'sndinfo chandiff'), manual: 'sndinfochandiff', textResult: true, renderLabel: 'Compare the channels',
    intro: 'Compares the two channels of a stereo sound sample by sample and reports where they differ. Identical channels mean a mono sound copied to both channels.',
    params: [{id: 'thresh', native: 'threshold', flag: '-t', type: 'number', desc: 'Largest difference not counted', range: [0, 1], rangeText: '0–1', init: 0, omitWhen: s => s.thresh === 0},
      {id: 'cnt', native: 'cnt', flag: '-n', type: 'integer', desc: 'Number of differences reported before CDP stops', range: [1, 1000], rangeText: '1–1000', note: 'CDP default 1', init: 1, omitWhen: s => s.cnt === 1}],
    modules: N.printed('chandiff.txt', t => /Badmatch|differ/i.test(t) ? 'channels differ' : /match|same|identical/i.test(t) ? 'channels identical' : ''),
    argv: ['@out', 'thresh', 'cnt'], outputPath: () => '',
    sourceCheck: N.stereo,
    notes: [N.note('CHANDIFF-001', 'The sample position CDP prints counts sample pairs (frames), as its usage text says.')]
  });
})();
