// SEARCH SIGSTART · definition for cdp-lib
// CDP: search sigstart infile1 [infile2 infile3 ...]. CDP prints the earliest time at which any of the files has signal.
(function () {
  const N = window.SNDINFO_COMMON;
  CDP.process({
    key: 'searchsigstart', ...SNDINFO_CMD('search', 'sigstart'), title: 'SEARCH SIGSTART', processId: 'cdp.search.sigstart',
    paths: N.paths('SIGSTART', 'search sigstart'), manual: 'searchsigstart', textResult: true, renderLabel: 'Find the first signal',
    params: [],
    intro: 'Finds the earliest time at which there is signal in any of the sounds: the amount of leading silence that could be cut from all of them together.',
    modules: [N.list('Sounds to search', 2), ...N.printed('sigstart.txt', t => { const v = N.grab(/OCCURS AT ([\d.]+)/i, t); return v ? 'first signal at ' + v + ' s' : ''; })],
    argv: ['@out'], outputPath: () => '',
    notes: [N.note('SIGSTART-001', 'The usage text shows infile2 as optional; CDP needs at least two files (“Insufficient input files”), as the manual says.')]
  });
})();
