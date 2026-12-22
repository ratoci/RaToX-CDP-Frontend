(() => {
  const {define, toggle, assets, job, textSet, safeName} = HOUSEKEEP;
  define('remove', {
    input: 'none', textResult: true, workerCode: HOUSEKEEP.fileWorker,
    intro: 'Ask CDP to remove numbered copies of the named file from the private render filesystem. The browser’s input files on disk remain untouched. This build stops with the engine fault shown below.',
    modules: [
      assets({label: 'Add numbered copies', target: 'Base filename (filename, e.g. source.wav)',
        help: 'Stage files such as source_001.wav and source_002.wav. The base file itself is optional.'}),
      job({report: 'remove-report.txt'}),
      ...textSet('Removal report')
    ],
    params: [toggle('all', '-a', 'Search every numbered slot', {states: ['stop after 10 misses', 'search all 999 slots']})],
    argv: ['@out', 'all'],
    outputPath: () => '',
    transformCommand: (cmd, ctx) => ({...cmd, argv: [cmd.argv[0], ctx.module('housekeepAssets').target(), ...cmd.argv.slice(1)]}),
    check: (_s, ctx) => safeName(ctx.module('housekeepAssets').target()) ? '' : 'Enter a base filename without a path or spaces.',
    errorHint: () => ' · This CDP build cannot run the command; see Engine notes.',
    notes: [{id: 'HOUSEKEEP-REMOVE-001', text: 'Desktop CDP and CDP WASM fail with Invalid process_type 20 before the deletion routine runs. No staged file is deleted by this build.'}]
  });
})();
