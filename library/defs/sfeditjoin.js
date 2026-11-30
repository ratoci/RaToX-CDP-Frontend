// SFEDIT JOIN · definition for cdp-lib
// CDP: sfedit join infile1 infile2 [infile3 ...] outfile [-wsplice] [-b] [-e]
// splice 0–5000 ms, default 15 (EDIT_JOIN, cdp2k/tklib1.c). At least two input files.
(function () {
  const S = window.SFEDIT_COMMON;
  CDP.process({
    key: 'sfeditjoin', ...SFEDIT_CMD('sfedit', 'join'), title: 'SFEDIT JOIN', processId: 'cdp.sfedit.join',
    paths: S.paths('JOIN', 'sfedit join'), manual: 'sfeditjoin', output: '' /* SFEDIT-007 */, dataPanel: true,
    intro: 'Joins sounds end to end, in the order listed, with a splice at each join.',
    params: [S.splice(), {id: 'begin', flag: '-b', type: 'switch', desc: 'Splice the start of the first sound (-b)'},
      {id: 'end', flag: '-e', type: 'switch', desc: 'Splice the end of the last sound (-e)'}],
    modules: [{use: 'labelledSources', roles: ['Sound 1 (infile1)', 'Sound 2 (infile2)'], more: n => 'Sound ' + n + ' (infile' + n + ')', min: 2, title: 'Sounds to join, in order',
      check: list => list.some(f => f.channels !== list[0].channels) ? 'Every sound must have the same channel count (sound 1: ' + list[0].channels + ').' : ''}],
    argv: ['splice', 'begin', 'end'],
    notes: [S.note('SFEDIT-007', 'Engine. With a list of input files CDP does not recognise the -f (float output) prefix on the output name; the page leaves it out. JOIN, JOINSEQ and JOINDYN need at least two input files (the manual shows the second as optional): CDP stops with “Insufficient input files”. The same sound may be given twice.')]
  });
})();
