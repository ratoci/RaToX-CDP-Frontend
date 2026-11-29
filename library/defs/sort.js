(() => {
  const {define, modes, field, toggle, assets, job, entries, textSet, text} = HOUSEKEEP;
  const list = 'sort-list.txt';
  const durationModes = {modes: [3, 4], unit: 's'};
  define('sort', {
    input: 'none', textResult: true, workerCode: HOUSEKEEP.fileWorker,
    modes: modes('File type', 'Sample rate', 'Duration bands', 'Logarithmic duration bands', 'Ascending duration', 'Check for rogues'),
    intro: 'Sort the named files in the worker filesystem. Leave the list empty to use all staged files in order. For an imported list, match each entry to its CDP filename below.',
    modules: [
      assets({label: 'Add files to inspect', reserved: [list, 'sort-report.txt']}),
      text('list', list, 'File list (listfile, one CDP filename per line or blank to use the loaded files)'),
      job({pattern: '^sort-list\\.(?:mot|stt|qdt|ant|pct|trt|fot|ett|ott|48|44|32|24|22|16|len)$',
        report: 'sort-report.txt', empty: 'CDP reported no anomalies.'}),
      ...textSet('Sorted lists and diagnostic report')
    ],
    params: [
      field('small', 'small', 'Upper edge of shortest duration band', [.005, 120], 1, durationModes),
      field('large', 'large', 'Lower edge of longest duration band', [.005, 120], 16, durationModes),
      field('step', 'step', 'Duration band increment', [.005, 60], 1, {modes: [3], unit: 's'}),
      field('ratio', 'step', 'Duration band ratio', [1.414, 8], 2, {modes: [4], unit: '×'}),
      toggle('omitDuration', '-l', 'Omit durations from output', {modes: [3, 4, 5]})
    ],
    argv: ['@module:list', '@out', 'small', 'large', 'step', 'ratio', 'omitDuration'],
    outputPath: () => '',
    transformCommand(cmd, ctx) {
      if (!cmd.tables[list].trim()) cmd.tables[list] = entries(ctx).map(file => file.name).join('\n') + '\n';
      return cmd;
    },
    check(s, ctx) {
      if (!ctx.command().tables[list].trim()) return 'Load files or enter a list to inspect.';
      if (ctx.mode === 3 || ctx.mode === 4) {
        if (Math.abs(s.large - s.small) < .000002) return 'Set different short and long duration boundaries.';
        let low = Math.min(s.small, s.large), high = Math.max(s.small, s.large);
        for (let i = 1; i < 512; i++) {
          low = ctx.mode === 3 ? low + s.step : low * s.ratio;
          if (low >= high) return '';
        }
        return 'Use fewer than 512 duration bands.';
      }
      return '';
    },
    notes: [
      {id: 'HOUSEKEEP-SORT-001', text: 'The engine takes small, large and step in modes 3 and 4, not mode 2. Mode 5 accepts -l. Type lists for quad and envelope data use .qdt and .ett.'},
      {id: 'HOUSEKEEP-SORT-002', text: 'Modes 1 and 2 rely on process exit to flush their list files. The HOUSEKEEP worker closes buffered streams before handing the file contents to the page.'}
    ]
  });
})();
