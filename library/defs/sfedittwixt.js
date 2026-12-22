// SFEDIT TWIXT · definition for cdp-lib
// CDP: sfedit twixt 1 infile1 infile2 ... outfile switch-times splicelen [-wweight] [-r]
//      sfedit twixt 2-3 infile1 infile2 ... outfile switch-times splicelen segcnt [-wweight] [-r]
//      sfedit twixt 4 infile1 infile2 ... outfile switch-times splicelen
// switch-times: ascending times that divide every file into segments (SWITCH_TIMES). splicelen 2–15 ms, segcnt 1–10000,
// weight 1–10 (integer) (cdp2k/tklib1.c, TWIXT). Modes 2–3 choose at random (clock seed). Mode 4 cuts infile1 only and
// writes one file per segment.
(function () {
  const S = window.SFEDIT_COMMON;
  CDP.process({
    key: 'sfedittwixt', ...SFEDIT_CMD('sfedit', 'twixt'), title: 'SFEDIT TWIXT', processId: 'cdp.sfedit.twixt',
    paths: S.paths('TWIXT', 'sfedit twixt'), manual: 'sfedittwixt', output: '' /* SFEDIT-007 */, dataPanel: true,
    intro: 'Switches between several sounds at the same switch times in all of them, as if they played in parallel on a multitrack.',
    modes: [{label: 'In sequence'}, {label: 'Permuted'}, {label: 'Random choice'}, {label: 'Edit only (cut infile1 into files)'}],
    params: [{id: 'splice', common: 'splice', native: 'splicelen', type: 'number', desc: 'Splice length', unit: 'ms', range: [2, 15], rangeText: '2–15 ms', init: 10},
      {id: 'segcnt', native: 'segcnt', type: 'integer', desc: 'Number of segments in the output', range: [1, 10000], rangeText: '1–10000', init: 8, modes: [2, 3]},
      {id: 'weight', native: 'weight', flag: '-w', type: 'integer', desc: 'infile1 occurs this many times more often', range: [0, 10], rangeText: '1–10; 0 = off', init: 0, omitWhen: s => s.weight === 0, modes: [1, 2, 3]},
      {id: 'rand', flag: '-r', type: 'switch', desc: 'Permute the order of the files at random (-r)', modes: [1, 2, 3]}],
    modules: [{use: 'labelledSources', roles: ['Sound 1 (infile1)', 'Sound 2 (infile2)'], more: n => 'Sound ' + n + ' (infile' + n + ')', min: 2, title: 'Sounds',
      check: list => list.some(f => f.channels !== list[0].channels) ? 'Every sound must have the same channel count.' : ''},
      {use: 'sourceCuts', modes: [1, 2, 3, 4], file: '/switch.txt', label: 'Switch times (switch-times, ascending; 0 and the end may be included)', ends: true, min: 2, gap: 0, init: '0 0.5 1 1.4',
        message: 'Place at least two switch times, in ascending order, within the first sound.'},
      {use: 'numberedWavs', modes: [4], label: 'Segment'}],
    outPattern: m => m === 4 ? '^(out|ou\\d+)\\.wav$' : undefined,
    argv: ['@module:sourceCuts', 'splice', 'segcnt', 'weight', 'rand'],
    notes: [S.note('SFEDIT-007', 'Engine. CDP does not recognise the -f prefix with a list of input files; the page leaves it out.'),
      S.note('TWIXT-001', 'Mode 4 names its outputs from the output name: the first segment is out.wav, the others ou1.wav, ou2.wav … (the name shortened by one letter). The usage text and manual list the modes as 1–3 and “2 Edit only”; Edit only is mode 4.'),
      S.note('TWIXT-002', 'Modes 2 and 3, and -r, choose at random with a clock seed: each render differs.')]
  });
})();
