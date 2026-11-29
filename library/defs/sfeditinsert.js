// SFEDIT INSERT · definition for cdp-lib
// CDP: sfedit insert mode infile insert outfile time [-wsplice] [-llevel] [-o]
// Modes: 1 seconds, 2 sample count, 3 grouped-sample count. time 0 to the length of infile in the mode's unit; splice
// 0–5000 ms (15); level FLTERR–128 (EDIT_MAXGAIN), default 1 (cdp2k/tklib1.c, EDIT_INSERT).
(function () {
  const S = window.SFEDIT_COMMON;
  CDP.process({
    key: 'sfeditinsert', ...SFEDIT_CMD('sfedit', 'insert'), title: 'SFEDIT INSERT', processId: 'cdp.sfedit.insert',
    paths: S.paths('INSERT', 'sfedit insert'), manual: 'sfeditinsert', output: '-f', dataPanel: true,
    intro: 'Inserts a second sound into the first at a given time: either pushing the rest of the first sound later, or (-o) overwriting it for the length of the insert.',
    modes: S.UNIT_MODES,
    params: [...S.time('time', 'time', 'Time in infile at which the insert starts', .5), S.splice(),
      {id: 'level', native: 'level', flag: '-l', type: 'number', desc: 'Gain of the inserted sound', range: [2e-6, 128], rangeText: '0.000002–128', init: 1},
      {id: 'over', flag: '-o', type: 'switch', desc: 'Overwrite the first sound (-o; default: push it apart)'}],
    modules: [{use: 'labelledSources', roles: ['First sound (infile)', 'Sound to insert (insert)'], swap: true, title: 'Input sounds',
      check: (list, c) => list[1] && list[1].channels !== list[0].channels ? 'Both sounds must have the same channel count.'
        // SFEDIT-009: with -o the insert must end before the end of the first sound.
        : list[1] && c.state.over && S.secondsOf(c.state, c, 'time') + list[1].d >= list[0].d ? 'With -o the insert must end before the end of the first sound (CDP: “Insertion will cut off whole end of first file”).' : ''}],
    markers: [S.marker('time', 'Insert')],
    argv: m => [S.tid('time', m), 'splice', 'level', 'over'],
    notes: [S.note('SFEDIT-009', 'With -o (overwrite) CDP refuses an insert that reaches the end of the first sound: “Insertion will cut off whole end of first file: use cut and splice.” The page checks this before rendering.')]
  });
})();
