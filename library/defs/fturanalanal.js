(() => {
  const P = PVOC_FIELDS;
  // Checks the mark list: increasing decimal times, at least four inside the analysis.
  function checkMarks(text, ctx) {
    const times = text.split(/\r?\n/).flatMap(s => s.split(';')[0].trim().split(/\s+/).filter(Boolean));
    const values = times.map(Number);
    if (times.some(s => !/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(s))) return 'The marklist needs decimal times in seconds.';
    if (values.some((v, i) => !Number.isFinite(v) || (i && v <= values[i - 1]))) return 'Mark times must be non-negative and strictly increasing.';
    if (values.filter(v => v < ctx.d).length < 4) return 'Enter at least four marks within the analysis duration.';
    return '';
  }
  P.process('fturanal', 'anal', 'fturanalanal', {
    sourceFile: CDP.analysisSource.wav, textResult: true, outputPath: () => '/out.txt', outPattern: '^out\\.txt$',
    intro: mode => 'Extract median formant frequencies and brightness from alternating head and tail regions.' +
      (mode === 1 ? '' : ' This mode can stop with a WASM memory error.'),
    dataPanel: true,
    modes: [{label: 'Heads and subdivided tails'}, {label: 'Heads and marked tails'}, {label: 'Tails only'}],
    params: [P.number('rand', '-r', 'Tail subdivision randomization', [0, 1], .2, '', {modes: [1], omitWhen: s => s.rand === .2})],
    modules: [
      {use: 'textFile', key: 'marks', file: '/marks.txt', label: 'Head and tail starts (marklist, increasing seconds, at least four marks)',
        init: '0\n0.1\n0.2\n0.3\n', loadFromPanel: true, check: checkMarks},
      {use: 'textResult', name: 'features.txt', label: 'Spectral features',
        openIn: [{label: 'Open in FTURANAL SYNTH', page: 'FturanalSynth.html', file: '/features.txt'}]}
    ],
    argv: ['@module:marks', 'rand'],
    notes: [{id: 'FTURANAL-001', text: 'The bundled build traps on valid marks in modes 2 and 3. In the alternate-mode allocation, the source sizes several arrays from itemcnt before it stores the mark count. The page passes the requested mode and reports CDP’s failure.'}]
  });
})();
