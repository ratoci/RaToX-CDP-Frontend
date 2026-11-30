// SNDINFO LENS · definition for cdp-lib
// CDP: sndinfo lens infile [infile2 ...]. CDP prints each file name and its duration.
(function () {
  const N = window.SNDINFO_COMMON;
  CDP.process({
    key: 'sndinfolens', ...SNDINFO_CMD('sndinfo', 'lens'), title: 'SNDINFO LENS', processId: 'cdp.sndinfo.lens',
    paths: N.paths('LENS', 'sndinfo lens'), manual: 'sndinfolens', textResult: true, renderLabel: 'List the durations',
    params: [],
    intro: 'Lists the duration of each of several sounds. CDP prints the names it was given (/in.wav, /in2.wav … in the order of the list).',
    modules: [N.list('Sounds to list', 2), ...N.printed('lens.txt')],
    argv: ['@out'], outputPath: () => '',
    notes: [N.note('LENS-001', 'Documentation. The usage text and manual show infile2 as optional; CDP needs at least two files (“Insufficient parameters on command line”).')]
  });
})();
