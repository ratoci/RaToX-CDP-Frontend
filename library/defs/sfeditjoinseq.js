// SFEDIT JOINSEQ · definition for cdp-lib
// CDP: sfedit joinseq infile [infile2 ...] outfile pattern [-wsplice] [-mmaxlen] [-b] [-e]
// pattern: the numbers of the input files (1 = first) in the order to join (JOINSEQ). splice 0–5000 ms (15); maxlen
// 1–32767 (MAX_LEN, cdp2k/tklib1.c). At least two input files.
(function () {
  const S = window.SFEDIT_COMMON;
  CDP.process({
    key: 'sfeditjoinseq', ...SFEDIT_CMD('sfedit', 'joinseq'), title: 'SFEDIT JOINSEQ', processId: 'cdp.sfedit.joinseq',
    paths: S.paths('JOINSEQ', 'sfedit joinseq'), manual: 'sfeditjoinseq', output: '' /* SFEDIT-007 */, dataPanel: true,
    intro: 'Joins the sounds end to end in the order given by a pattern of sound numbers. A sound may appear any number of times.',
    params: [S.splice(),
      {id: 'maxlen', native: 'maxlen', flag: '-m', type: 'integer', desc: 'Number of pattern items to use', range: [0, 32767], rangeText: '1–32767; 0 = off (all)', init: 0, omitWhen: s => s.maxlen === 0},
      {id: 'begin', flag: '-b', type: 'switch', desc: 'Splice the start of the first sound (-b)'},
      {id: 'end', flag: '-e', type: 'switch', desc: 'Splice the end of the last sound (-e)'}],
    modules: [{use: 'labelledSources', roles: ['Sound 1 (infile)', 'Sound 2 (infile2)'], more: n => 'Sound ' + n + ' (infile' + n + ')', min: 2, title: 'Sounds (numbered from 1)',
      check: list => list.some(f => f.channels !== list[0].channels) ? 'Every sound must have the same channel count (sound 1: ' + list[0].channels + ').' : ''},
      {use: 'textFile', file: '/pattern.txt', label: 'Pattern (pattern): sound numbers, separated by spaces or new lines', init: '1 2 1 1 2', rows: 3, loadFromPanel: true,
        check(text, c) {
          const n = Object.keys(c.inputFiles()).length, v = text.trim().split(/\s+/).filter(Boolean).map(Number);
          if (!v.length) return 'Enter the pattern: the numbers of the sounds, in order.';
          const bad = v.find(x => !Number.isInteger(x) || x < 1 || x > n); return bad !== undefined ? 'Pattern value ' + bad + ' is not a sound number (1–' + n + ').' : '';
        }}],
    argv: ['@module:textFile', 'splice', 'maxlen', 'begin', 'end'],
    notes: [S.note('SFEDIT-007', 'Engine. CDP does not recognise the -f prefix with a list of input files; the page leaves it out. At least two input files are needed.')]
  });
})();
