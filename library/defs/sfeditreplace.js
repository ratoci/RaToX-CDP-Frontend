// SFEDIT REPLACE · definition for cdp-lib
// CDP: sfedit replace mode infile insert outfile time endtime [-wsplice] [-llevel]
// Modes 1–3 (EDIT_INSERT2 maxmode 3). In modes 2–3 CDP reads time and endtime as sample counts, but checks them against
// the range 0 to the duration in seconds ("dd", cdp2k/parstruct.c and tklib1.c): SFEDIT-006. splice 0–5000 ms (15);
// level FLTERR–128, default 1.
(function () {
  const S = window.SFEDIT_COMMON;
  CDP.process({
    key: 'sfeditreplace', ...SFEDIT_CMD('sfedit', 'replace'), title: 'SFEDIT REPLACE', processId: 'cdp.sfedit.replace',
    paths: S.paths('REPLACE', 'sfedit replace'), manual: 'sfeditreplace', output: '-f', dataPanel: true,
    intro: 'Replaces the part of the first sound between time and endtime with the second sound. The second sound must be at least as long as the part replaced.',
    modes: S.UNIT_MODES,
    params: [{id: 'time', native: 'time', type: 'number', desc: 'Start of the part replaced', unit: 's', range: [0, d => d], rangeText: '0 to source duration', init: .5, modes: [1]},
      {id: 'endtime', native: 'endtime', type: 'number', desc: 'End of the part replaced', unit: 's', range: [0, d => d], rangeText: '0 to source duration', init: 1, modes: [1]},
      // SFEDIT-006: sample counts, limited by CDP to the duration in seconds.
      {id: 'timeN', native: 'time', type: 'number', desc: 'Start of the part replaced', unit: 'samples', range: [0, d => d], rangeText: 'CDP limits it to 0 to the duration in seconds (SFEDIT-006)', init: 1, modes: [2, 3]},
      {id: 'endtimeN', native: 'endtime', type: 'number', desc: 'End of the part replaced', unit: 'samples', range: [0, d => d], rangeText: 'CDP limits it to 0 to the duration in seconds', init: 2, modes: [2, 3]}, S.splice(),
      {id: 'level', native: 'level', flag: '-l', type: 'number', desc: 'Gain of the inserted sound', range: [2e-6, 128], rangeText: '0.000002–128', init: 1}],
    modules: [{use: 'labelledSources', roles: ['First sound (infile)', 'Sound to insert (insert)'], swap: true, title: 'Input sounds',
      check: (list, c) => list[1] && list[1].channels !== list[0].channels ? 'Both sounds must have the same channel count.'
        : c.mode === 1 && list[1] && list[1].d < c.state.endtime - c.state.time - 1e-9 ? 'The sound to insert (' + list[1].d.toFixed(3) + ' s) is shorter than the part replaced.' : ''}],
    markers: [S.marker('time', 'Time', {secondsOnly: true}), S.marker('endtime', 'Endtime', {secondsOnly: true})],
    argv: m => m === 1 ? ['time', 'endtime', 'splice', 'level'] : ['timeN', 'endtimeN', 'splice', 'level'],
    check: (s, c) => (c.mode === 1 ? s.endtime <= s.time : s.endtimeN <= s.timeN) ? 'endtime must be after time.' : '',
    notes: [S.note('SFEDIT-006', 'Engine. In modes 2 and 3 CDP reads time and endtime as sample counts but checks them against the duration in seconds, so only values up to the duration (2 for a 2-second sound) pass the check, and CDP then stops (“Insert time too close to start of file” or “Overwrite endtime is beyond end of infile”). Modes 2 and 3 cannot be used; the page offers them as CDP does.')]
  });
})();
