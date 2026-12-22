// SFEDIT SPHINX · definition for cdp-lib
// CDP: sfedit sphinx 1 infile1 infile2 ... outfile switch-times splicelen [-wweight] [-r]
//      sfedit sphinx 2-3 infile1 infile2 ... outfile switch-times splicelen segcnt [-wweight] [-r]
// switch-times: one column of ascending times per input file, the same number of rows in every column
// (MANY_SWITCH_TIMES). splicelen 2–15 ms, segcnt 1–10000, weight 1–10 (cdp2k/tklib1.c, SPHINX).
(function () {
  const S = window.SFEDIT_COMMON;
  function check(text, c) {
    const n = Object.keys(c.inputFiles()).length, rows = text.split(/\n/).map(l => l.replace(/;.*/, '').trim()).filter(Boolean).map(l => l.split(/\s+/).map(Number));
    if (rows.length < 2) return 'Enter at least two rows of switch times.';
    for (const [i, r] of rows.entries()) {
      if (r.length !== n || r.some(v => !Number.isFinite(v) || v < 0)) return 'Switch times, row ' + (i + 1) + ': one time per sound (' + n + ' columns).';
      if (i && r.some((v, k) => v <= rows[i - 1][k])) return 'Switch times, row ' + (i + 1) + ': the times in each column must increase.';
    }
    return '';
  }
  CDP.process({
    key: 'sfeditsphinx', ...SFEDIT_CMD('sfedit', 'sphinx'), title: 'SFEDIT SPHINX', processId: 'cdp.sfedit.sphinx',
    paths: S.paths('SPHINX', 'sfedit sphinx'), manual: 'sfeditsphinx', output: '' /* SFEDIT-007 */, dataPanel: true,
    intro: 'Switches between several sounds, each with its own switch times: the Nth switch time of one sound corresponds to the Nth of the others.',
    modes: [{label: 'In sequence'}, {label: 'Permuted'}, {label: 'Random choice'}],
    params: [{id: 'splice', common: 'splice', native: 'splicelen', type: 'number', desc: 'Splice length', unit: 'ms', range: [2, 15], rangeText: '2–15 ms', init: 10},
      {id: 'segcnt', native: 'segcnt', type: 'integer', desc: 'Number of segments in the output', range: [1, 10000], rangeText: '1–10000', init: 8, modes: [2, 3]},
      {id: 'weight', native: 'weight', flag: '-w', type: 'integer', desc: 'infile1 occurs this many times more often', range: [0, 10], rangeText: '1–10; 0 = off', init: 0, omitWhen: s => s.weight === 0},
      {id: 'rand', flag: '-r', type: 'switch', desc: 'Permute the order of the files at random (-r)'}],
    modules: [{use: 'labelledSources', roles: ['Sound 1 (infile1)', 'Sound 2 (infile2)'], more: n => 'Sound ' + n + ' (infile' + n + ')', min: 2, title: 'Sounds (one column of switch times each)',
      check: list => list.some(f => f.channels !== list[0].channels) ? 'Every sound must have the same channel count.' : ''},
      {use: 'textFile', file: '/switch.txt', label: 'Switch times (switch-times): one row per switch, one column per sound, seconds', init: '0 0\n0.4 0.2\n0.8 0.5\n1.2 0.9\n1.4 1.3', rows: 8, loadFromPanel: true, check}],
    argv: ['@module:textFile', 'splice', 'segcnt', 'weight', 'rand'],
    notes: [S.note('SFEDIT-007', 'Engine. CDP does not recognise the -f prefix with a list of input files; the page leaves it out.'),
      S.note('TWIXT-002', 'Modes 2 and 3, and -r, choose at random with a clock seed: each render differs.')]
  });
})();
