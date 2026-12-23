(() => {
  const {define, modes, text, integer, assets, job, entries} = HOUSEKEEP;
  const batchFile = 'template.bat', valuesFile = 'values.txt', output = 'expanded.bat';
  const example = 'modify loudness 1 input.wav example.wav 1\n';
  const column = (id, native, desc, init) => integer(id, native, desc, [1, 40], init);
  function check(ctx, tables) {
    const s = ctx.state, files = entries(ctx);
    const lines = tables[batchFile].trim().split(/\r?\n/).filter(line => line.trim() && !line.trimStart().startsWith(';'));
    const rows = lines.map(line => line.trim().split(/\s+/));
    const values = tables[valuesFile].trim().split(/\s+/).filter(Boolean);
    if (!files.length) return 'Load at least one source soundfile.';
    if (!(s.inputColumn < s.outputColumn && s.outputColumn < s.valueColumn)) {
      return 'Input, output and parameter columns must increase in that order.';
    }
    if (!rows.length || rows.some(row => row.length < Math.max(5, s.valueColumn) || row.length !== rows[0].length)) {
      return 'Use a batch with equally many columns on every command line and at least five columns.';
    }
    if (values.length !== files.length) return 'Enter exactly one replacement value per loaded soundfile.';
    if (ctx.mode === 1 && rows.some(row => row[s.inputColumn - 1] !== rows[0][s.inputColumn - 1] || row[s.valueColumn - 1] !== rows[0][s.valueColumn - 1])) {
      return 'Mode 1 requires the same input filename and parameter value on every line of the template.';
    }
    const encoder = new TextEncoder();
    // True when the expanded command line stays under 200 bytes. File name, output name and value replace three
    // columns.
    const fits = (row, rowIndex, file, fileIndex) => {
      const expanded = [...row];
      const dot = file.name.lastIndexOf('.');
      const stem = dot < 0 ? file.name : file.name.slice(0, dot);
      const ext = dot < 0 ? '' : file.name.slice(dot);
      for (const [column, value] of [
        [s.inputColumn, file.name], [s.outputColumn, stem + '_b' + (ctx.mode === 1 ? rowIndex : '') + ext], [s.valueColumn, values[fileIndex]]
      ]) {
        if (column !== 1) expanded[column - 1] = value;
      }
      return encoder.encode(expanded.join(' ') + '\n').length < 200;
    };
    if (rows.some((row, i) => ctx.mode === 1
      ? files.some((file, j) => !fits(row, i, file, j))
      : i < files.length && !fits(row, i, files[i], i))) {
      return 'Keep generated command lines under 200 UTF-8 bytes.';
    }
    if (encoder.encode(rows[0][s.valueColumn - 1]).length >= 200 || encoder.encode(rows[0][s.inputColumn - 1]).length >= 200 ||
        values.some(word => encoder.encode(word).length >= 199)) return 'Shorten the template or replacement value.';
    return '';
  }
  define('batchexpand', {
    input: 'none', textResult: true, workerCode: HOUSEKEEP.fileWorker,
    modes: modes('Repeat the template for each input', 'Replace one template line per input'),
    intro: 'Write a new CDP batch file. Column numbers count individual whitespace-separated words, starting at 1. In mode 2 CDP stops when either the template lines or the selected sources run out.',
    modules: [
      assets({label: 'Add source soundfiles', reserved: [batchFile, valuesFile, output]}),
      text('template', batchFile, 'Batch template (batchfile, one CDP command per line)', {init: example}),
      text('values', valuesFile, 'Replacement parameters (datafile, one value per soundfile)', {init: '1\n'}),
      job({pattern: '^expanded\\.bat$'}),
      ...HOUSEKEEP.textSet('Expanded batch file')
    ],
    params: [
      column('inputColumn', 'ic', 'Input filename column', 4),
      column('outputColumn', 'oc', 'Output filename column', 5),
      column('valueColumn', 'pc', 'Parameter column', 6)
    ],
    argv: ['@module:template', '@out', '@module:values', 'inputColumn', 'outputColumn', 'valueColumn'],
    outputPath: () => output,
    transformCommand: (cmd, ctx) => ({...cmd, argv: [...cmd.argv.slice(0, 3), ...entries(ctx).map(file => file.name), ...cmd.argv.slice(3)]}),
    check: (_s, ctx) => check(ctx, ctx.command().tables),
    notes: [
      {id: 'HOUSEKEEP-BATCHEXPAND-001', text: 'The CLI usage omits the required new batch filename. It goes after the soundfiles and before the replacement parameter datafile.'},
      {id: 'HOUSEKEEP-BATCHEXPAND-002', text: 'The engine assembles each output line in a fixed 200-byte buffer. The editor checks the actual expanded lines, including replacements.'}
    ]
  });
})();
