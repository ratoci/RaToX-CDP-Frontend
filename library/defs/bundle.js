(() => {
  const {define, modes, assets, job, entries, textSet} = HOUSEKEEP;
  define('bundle', {
    input: 'none', textResult: true, workerCode: HOUSEKEEP.fileWorker,
    modes: modes('All files', 'Non-text CDP files', 'Match file type', 'Match type and properties', 'Match type, properties and channels'),
    intro: 'List the staged files in order. Modes 3–5 compare each file with the first non-text file using the CDP file classifier.',
    modules: [
      assets({label: 'Add files to list', reserved: ['bundle.txt']}),
      job({pattern: '^bundle\\.txt$'}),
      ...textSet('File list')
    ],
    outputPath: () => 'bundle.txt',
    transformCommand: (cmd, ctx) => ({...cmd, argv: [...cmd.argv.slice(0, 2), ...entries(ctx).map(file => file.name), cmd.argv.at(-1)]}),
    check: (_s, ctx) => entries(ctx).length ? '' : 'Load at least one file.',
    notes: [
      {id: 'HOUSEKEEP-BUNDLE-001', text: 'Mode 4 already compares channel count for soundfiles, so mode 5 includes the same soundfiles as mode 4.'},
      {id: 'HOUSEKEEP-BUNDLE-002', text: 'Mode 1 allows arbitrary files after the first. CDP must be able to classify the first entry as sound, CDP binary data, or text.'}
    ]
  });
})();
