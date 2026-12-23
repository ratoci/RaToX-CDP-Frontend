(() => {
  const {define, modes, integer, toggle, assets, job, entries, escapePattern} = HOUSEKEEP;
  const baseName = name => name.replace(/\.[^.]+$/, '');
  const extension = name => name.slice(baseName(name).length);
  const output = name => (baseName(name) ? baseName(name) : 'source') + '_copy' + (extension(name) || '.txt');
  // Output file pattern: one copy with the same name in mode 1, numbered copies in the other mode.
  function parameters(mode, files) {
    if (!files.length) return '';
    return mode === 1 ? '^' + escapePattern(output(files[0].name)) + '$' :
      '^' + escapePattern(baseName(files[0].name)) + '_[0-9]{3}' + escapePattern(extension(files[0].name)) + '$';
  }
  define('copy', {
    input: 'none', textResult: true, workerCode: HOUSEKEEP.fileWorker,
    modes: modes('Copy once', 'Make numbered copies'),
    intro: mode => mode === 1
      ? 'Copy one CDP sound, analysis or text file to a new file. CDP copies the contents and can rewrite file headers or text spacing.'
      : 'Make numbered copies of the first soundfile. Load any existing copies after it to give CDP the same collision checks in the private render filesystem.',
    modules: [
      assets({label: mode => mode === 1 ? 'Add the file to copy' : 'Add source and any existing copies',
        role: (i, mode) => i === 0 ? 'source' : mode === 2 ? 'existing copy' : 'unused in mode 1'}),
      job({pattern: ctx => parameters(ctx.mode, entries(ctx)), report: 'copy-report.txt'}),
      {use: 'housekeepCopies', key: 'textResult'}
    ],
    params: [
      integer('count', 'count', 'Number of duplicates', [1, 999], 1, {modes: [2]}),
      toggle('ignore', '-i', 'Skip already existing numbers', {modes: [2]})
    ],
    argv: ['@out', 'count', 'ignore'],
    outputPath: () => '',
    transformCommand(cmd, ctx) {
      const first = entries(ctx)[0]?.name || 'source.wav';
      const argv = [...cmd.argv.slice(0, 2), first, ...(ctx.mode === 1 ? [output(first)] : cmd.argv.slice(2))];
      return {...cmd, argv};
    },
    check(_s, ctx) {
      const files = entries(ctx);
      if (!files.length) return 'Load the source file.';
      if (ctx.mode === 1 && files.slice(1).some(file => file.name === output(files[0].name))) return 'Rename or remove the staged file with the same name as the copy.';
      if (ctx.mode === 2 && !extension(files[0].name)) return 'Give the source soundfile its filename extension.';
      return ctx.mode === 1 ? HOUSEKEEP_FAULTS.copyText(files[0]) : '';
    },
    notes: [{id: 'HOUSEKEEP-COPY-001', text: 'The word-list reader uses a fixed text buffer. Long lines can be split mid-word. The editor checks the line length for text copies.'}]
  });
})();
