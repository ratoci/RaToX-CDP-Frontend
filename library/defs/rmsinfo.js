(() => {
  const time = (id, desc) => ({id, native: id, desc, type: 'number', unit: 's', optional: true, init: null,
    range: [0, duration => duration], rangeText: id === 'startpos' ? '0 s to source duration, omitted = start of source' : 'after startpos to source duration, omitted = end of source'});
  CDP.process({
    key: 'rmsinfo', program: 'rmsinfo', title: 'RMSINFO', manual: 'rmsinfo', engine: ['rmsinfo'], standaloneEngine: 'rmsinfo',
    paths: {cdp: 'Time domain › M-C TOOLKIT › RMSINFO', command: 'rmsinfo'},
    intro: 'Report RMS, average and DC levels for each source channel over the selected time range.',
    renderLabel: 'Scan levels', textResult: true,
    params: [{id: 'normalised', type: 'switch', flag: '-n', desc: 'Include equivalent normalised levels', states: ['omit', 'report RMS and average at 0 dBFS peak']},
      time('startpos', 'Scan start'), time('endpos', 'Scan end')],
    argv: ['normalised', '@out', 'startpos', 'endpos'], outputPath: () => '',
    transformCommand: (_cmd, ctx) => {
      const {normalised, startpos, endpos} = ctx.state;
      return {argv: [...(normalised ? ['-n'] : []), '/in.wav',
        ...(startpos !== null || endpos !== null ? [String(startpos ?? 0)] : []), ...(endpos !== null ? [String(endpos)] : [])], tables: {}};
    },
    check: (s, ctx) => s.endpos !== null && Math.trunc(s.endpos * ctx.rate) <= Math.trunc((s.startpos ?? 0) * ctx.rate)
      ? 'CDP: “Error: endpos must be beyond startpos.” Choose distinct sample frames.' : '',
    modules: [{use: 'printedResult', name: 'rmsinfo.txt'}, {use: 'textResult', name: 'rmsinfo.txt', label: 'CDP level report'}],
    notes: [{id: 'RMSINFO-001', text: 'An end time beyond the source produces an error in the executable despite a warning that says it will be reset to the end.'}]
  });
})();
