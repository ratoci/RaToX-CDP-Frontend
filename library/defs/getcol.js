// GETCOL · definition for cdp-lib
// CDP: getcol infile outfile colno [skiplines] [-e]        (tabedit/getcol.c; -ec also skips comment lines only)
(function () {
  const S = window.SYSUTILS;
  S.define('getcol', {
    intro: 'Writes one column of a text file of columns (a breakpoint file, a score) to a new file, for example to edit it with COLUMNS and put it back with PUTCOL.',
    modules: [S.input('infile', '/in.txt', 'infile: lines of columns separated by spaces or tabs', '0 1\n0.5 0.25\n1 0.8\n2 0\n')],
    outputPath: () => '/out.txt',
    params: [
      {id: 'colno', native: 'colno', type: 'integer', desc: 'Column to extract (1 = first)', range: [1, 1000], rangeText: '1 or more', init: 2},
      {id: 'skip', native: 'skiplines', type: 'integer', desc: 'Lines to skip at the start of the file', range: [0, 100000], rangeText: '0 or more; 0 = left out', init: 0, omitWhen: s => !s.skip},
      {id: 'ign', flag: '-e', type: 'switch', desc: 'Ignore lines holding only “e” or “s” (Csound scores) and comment lines starting with “;”'}],
    argv: ['@module:infile', '@out', 'colno', 'skip', 'ign'],
    notes: [...S.NOTES,
      S.note('GETCOL-001', 'Documentation. The manual leaves out -e. Skipped lines count blank lines too; with -e the ignored lines still count.')]
  });
})();
