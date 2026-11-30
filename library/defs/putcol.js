// PUTCOL · definition for cdp-lib
// CDP: putcol columnfile intofile outfile colno -r|-i [[-]skiplines] [-e]        (tabedit/putcol.c)
(function () {
  const S = window.SYSUTILS;
  S.define('putcol', {
    intro: 'Puts a column of numbers into a text file of columns: it replaces column colno or is inserted at that position. The other columns are kept.',
    modules: [S.input('column', '/column.txt', 'columnfile: the new column, one value per line', '7\n8\n9\n'),
      S.input('into', '/into.txt', 'intofile: the file of columns that receives it', '0 1\n1 0.5\n2 0\n')],
    outputPath: () => '/out.txt',
    params: [
      {id: 'colno', native: 'colno', type: 'integer', desc: 'Position of the column', range: [1, 1000], rangeText: '1 or more', init: 2},
      {id: 'how', native: '-r|-i', type: 'choice', desc: 'The new column', options: ['Replaces the column (-r)', 'Is inserted at the position (-i)'], args: ['-r', '-i'], init: 0},
      {id: 'skip', native: 'skiplines', type: 'integer', desc: 'Lines of intofile to pass over first', range: [0, 100000], rangeText: '0 or more; 0 = left out', init: 0, omitWhen: s => !s.skip,
        value: s => (s.drop ? '-' : '') + s.skip},
      {id: 'drop', native: '-skiplines', type: 'switch', desc: 'Throw the skipped lines away (-skiplines) instead of keeping them', activeWhen: s => s.skip > 0},
      {id: 'ign', flag: '-e', type: 'switch', desc: 'Ignore lines holding only “e” or “s” and comment lines starting with “;”'}],
    argv: ['@module:column', '@module:into', '@out', 'colno', 'how', 'skip', 'drop', 'ign'],
    notes: [...S.NOTES,
      S.note('PUTCOL-001', 'CDP writes a blank line after every line of the result; the page shows the file as CDP writes it.')]
  });
})();
