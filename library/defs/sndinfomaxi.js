// SNDINFO MAXI · definition for cdp-lib
// CDP: sndinfo maxi infile infile2 [infile3 ...] outfile. CDP prints each name and its peak level and writes the levels to outfile.
(function () {
  const N = window.SNDINFO_COMMON;
  CDP.process({
    key: 'sndinfomaxi', ...SNDINFO_CMD('sndinfo', 'maxi'), title: 'SNDINFO MAXI', processId: 'cdp.sndinfo.maxi',
    paths: N.paths('MAXI', 'sndinfo maxi'), manual: 'sndinfomaxi', textResult: true, renderLabel: 'List the peak levels',
    outputPath: () => '/out.txt', outPattern: '^out\\.txt$',
    params: [],
    intro: 'Lists the peak level (0–1) of each of several sounds and writes the levels to a text file, one per line, in the order of the list.',
    modules: [N.list('Sounds to measure', 2), {use: 'textResult', label: 'Levels written by CDP (outfile)', name: 'maxi.txt'}],
    argv: [],
    notes: [N.note('MAXI-001', 'Documentation. The manual says the text file holds the names and levels; CDP writes the levels only (it prints the names with the levels).')]
  });
})();
