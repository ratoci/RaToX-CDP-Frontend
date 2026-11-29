// MODIFY FINDPAN · definition for cdp-lib
// CDP: modify findpan infile time
// time "d", 0 to the source duration (cdp2k/tklib1.c FIND_PANPOS). Stereo input. CDP writes no file: it prints the
// channel levels and the pan position at that time. The page keeps the printed text as the result (printedResult).
(function () {
  const D = window.MODIFY_COMMON;
  CDP.process({
    key: 'findpan', ...MODIFY_CMD('modify', 'findpan'), title: 'FINDPAN', processId: 'cdp.modify.findpan',
    paths: D.paths('FINDPAN', 'modify findpan'), manual: 'findpan', textResult: true, renderLabel: 'Find the pan position',
    intro: 'Reports the stereo position of a sound at a given time, from the levels of the two channels. The result is only meaningful for a sound that was panned (for example with SPACE mode 1); click on the waveform to set the time.',
    params: [
      {id: 'time', native: 'time', type: 'number', desc: 'Time to measure', unit: 's', range: [0, d => d], rangeText: '0–source duration', init: d => d / 2}
    ],
    markers: [{id: 'time', label: 'Time', get: s => s.time, set: (s, t, c) => { s.time = Math.max(0, Math.min(t, c.source.d)); }, scale: (s, k) => { s.time *= k; }}],
    modules: [{use: 'printedResult', name: 'findpan.txt'}, {use: 'textResult', label: 'Text printed by CDP', name: 'findpan.txt',
      summary: text => { const m = /Panning position is ([-\d.]+)/i.exec(text); return m ? 'Rendered · pan position ' + m[1] : 'Rendered'; }}],
    argv: ['@out', 'time'], outputPath: () => '',
    sourceCheck: D.stereo,
    notes: [D.note('FINDPAN-001', 'CDP’s own warning: the position is computed from the two channel levels with CDP’s pan law, so it is only meaningful for a sound that was panned to one position; for other stereo material the number is misleading.')],
    fitDesc: s => 'The time was set for a ' + s.toFixed(3) + ' s source.'
  });
})();
