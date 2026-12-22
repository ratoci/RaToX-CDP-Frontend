(() => {
  const {define, assets, job, entries, textSet} = HOUSEKEEP;
  define('disk', {
    input: 'none', textResult: true, workerCode: HOUSEKEEP.fileWorker,
    intro: 'Ask CDP for available disk space and estimated recording time. A soundfile supplies its sample rate. Other inputs use 44100 Hz. This build stops with the engine fault shown below.',
    modules: [
      assets({label: 'Add a reference file', role: i => i === 0 ? 'reference' : 'unused'}),
      job({report: 'disk-report.txt'}),
      ...textSet('Disk report')
    ],
    argv: ['@out'],
    outputPath: () => '',
    transformCommand: (cmd, ctx) => ({...cmd, argv: [...cmd.argv, entries(ctx)[0]?.name || 'reference.wav']}),
    check: (_s, ctx) => entries(ctx).length ? '' : 'Load one reference file.',
    errorHint: () => ' · This CDP build cannot run the command; see Engine notes.',
    notes: [{id: 'HOUSEKEEP-DISK-001', text: 'Desktop CDP and CDP WASM try to create an output file for this terminal-only command and fail with Invalid process_type 14. The browser cannot measure native disk space.'}]
  });
})();
