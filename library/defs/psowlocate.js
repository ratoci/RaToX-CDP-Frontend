// PSOW LOCATE · definition for cdp-lib
// CDP: psow locate infile pitch-brkpnt-data time
// time "d" 0–duration (0) (setup_psow_param_ranges_and_defaults). No output file: CDP prints
// "INFO: TIME t IS NEAREST GRAIN START g". psow.c case PSOW_LOCATE takes the first grain start at or after time (PSOW-003)
// and prints nothing when time is after the last grain start.
(function () {
  const P = window.PSOW_COMMON;
  const found = (cuts, c) => P.nextGrain(cuts, Math.round(c.state.time * c.source.rate));
  CDP.process({
    key: 'psowlocate', ...PSOW_CMD('psow', 'locate'), title: 'PSOW LOCATE', processId: 'cdp.psow.locate',
    paths: P.paths('LOCATE', 'psow locate'), manual: 'psowlocate', dataPanel: true, mono: true, textResult: true, renderLabel: 'Locate the grain',
    intro: 'Reports the exact time of a grain start near the given time, for use in other PSOW processes or in a cut. CDP prints the result; it writes no sound. The FOF map shows the grain before the render.',
    params: [{id: 'time', native: 'time', type: 'number', desc: 'Time near which to find a grain start', unit: 's', range: [0, d => d], rangeText: '0 to source duration; click the waveform', init: d => d / 2}],
    markers: [P.marker('time', 'time')],
    modules: [...P.modules({
      chunks: (cuts, c) => { const i = found(cuts, c); return i < 0 ? [] : [{a: cuts[i], b: i + 1 < cuts.length ? cuts[i + 1] : c.source.samples.length, label: 'grain ' + (i + 1) + ' starts ' + P.secs(c, cuts[i])}]; },
      select: list => list.length ? 0 : null,
      check: (cuts, c) => found(cuts, c) < 0 ? 'time is after the last grain start (' + P.secs(c, cuts.at(-1)) + '): CDP would print nothing.' : '',
      help: 'Grain starts found by CDP with the pitch trace above. The shaded grain is the one LOCATE reports: the first grain start at or after time (PSOW-003). Click a grain to see it in the grain lens; drag to pan; Ctrl-wheel zooms.'}),
      {use: 'printedResult', name: 'locate.txt'}, {use: 'textResult', label: 'Text printed by CDP', name: 'locate.txt',
        summary: text => { const m = /NEAREST GRAIN START ([\d.]+)/.exec(text); return m ? 'Rendered · grain start ' + m[1] + ' s' : 'Rendered · CDP printed no grain start'; }}],
    argv: ['@out', '@module:pitchTrace', 'time'], outputPath: () => '',
    notes: [...P.NOTES,
      P.note('LOCATE', 'The usage text says “nearest” grain start; CDP reports the first one at or after time (PSOW-003). After the last grain start CDP prints nothing and ends without an error; the page checks this before the render.')]
  });
})();
