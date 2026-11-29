// SFEDIT JOINDYN · definition for cdp-lib
// CDP: sfedit joindyn infile [infile2 ...] outfile pattern [-wsplice] [-b] [-e]
// pattern: lines of "sound-number level" (level 0–1) (JOINSEQDYN). splice 0–5000 ms (15). At least two input files.
(function () {
  const S = window.SFEDIT_COMMON;
  CDP.process({
    key: 'sfeditjoindyn', ...SFEDIT_CMD('sfedit', 'joindyn'), title: 'SFEDIT JOINDYN', processId: 'cdp.sfedit.joindyn',
    paths: S.paths('JOINDYN', 'sfedit joindyn'), manual: 'sfeditjoindyn', output: '' /* SFEDIT-007 */, dataPanel: true,
    intro: 'Joins the sounds end to end in the order given by a pattern, each item with its own level.',
    params: [S.splice(), {id: 'begin', flag: '-b', type: 'switch', desc: 'Splice the start of the first sound (-b)'},
      {id: 'end', flag: '-e', type: 'switch', desc: 'Splice the end of the last sound (-e)'}],
    modules: [{use: 'labelledSources', roles: ['Sound 1 (infile)', 'Sound 2 (infile2)'], more: n => 'Sound ' + n + ' (infile' + n + ')', min: 2, title: 'Sounds (numbered from 1)',
      check: list => list.some(f => f.channels !== list[0].channels) ? 'Every sound must have the same channel count (sound 1: ' + list[0].channels + ').' : ''},
      {use: 'textFile', file: '/pattern.txt', label: 'Pattern (pattern): one “sound-number level” pair per line, level 0–1', init: '1 0.5\n2 0.75\n2 1\n1 0.6\n1 0.3', rows: 6, loadFromPanel: true,
        check(text, c) {
          const n = Object.keys(c.inputFiles()).length, rows = text.split(/\n/).map(l => l.trim()).filter(Boolean).map(l => l.split(/\s+/).map(Number));
          if (!rows.length) return 'Enter the pattern: one sound number and level per line.';
          for (const [i, r] of rows.entries()) {
            if (r.length !== 2 || !Number.isInteger(r[0]) || r[0] < 1 || r[0] > n) return 'Pattern line ' + (i + 1) + ': a sound number 1–' + n + ' and a level.';
            if (!(r[1] >= 0 && r[1] <= 1)) return 'Pattern line ' + (i + 1) + ': the level must be 0–1.';
          }
          return '';
        }}],
    argv: ['@module:textFile', 'splice', 'begin', 'end'],
    notes: [S.note('SFEDIT-007', 'Engine. CDP does not recognise the -f prefix with a list of input files; the page leaves it out. At least two input files are needed.'),
      S.note('SFEDIT-008', 'The parameter table gives the -w splice of JOINDYN as a whole number, but CDP reads a decimal value and uses it.')]
  });
})();
