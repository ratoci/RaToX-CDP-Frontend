(() => {
  const S = SPECTRAL;
  CDP.process({
    key: 'matrix', title: 'MATRIX', program: 'matrix', argv0: 'matrix', manual: 'matrix', processId: 'cdp.matrix.matrix', engine: ['matrix'],
    // Code added to the render worker.
    workerCode: function (jobs) {
      // Worker: returns both files of the matrix mode in reverse order, so that the sound comes first.
      jobs.matrix = async ({argv}, run) => {
        const files = await run(argv, undefined, undefined, /^out\.(txt|wav)$/);
        return {outs: [...files].reverse()};
      };
    },
    intro: 'Transform the FFT of a mono sound. Mode 1 generates and applies a matrix. Mode 2 reads that text matrix. Modes 3 and 4 edit the FFT phase directly.',
    paths: {cdp: 'Spectral domain › SPECNU › MATRIX', command: 'matrix matrix'},
    modes: S.modes('Generate and apply a matrix', 'Apply a loaded matrix', 'Exchange real and imaginary parts', 'Invert phase'),
    params: [
      S.integer('analchans', 'FFT size', [2, 16384], 1024, '', {modes: [1, 3, 4], rangeText: 'powers of two, 2–16384'}),
      S.integer('winoverlap', 'Window overlap', [1, 4], 3, '', {modes: [1, 3, 4]}),
      S.toggle('cyclic', '-c', 'Matrix application', {states: ['same matrix per window', 'successive powers of the matrix'], modes: [1, 2]})
    ],
    sourceCheck: (_s, {source}) => source && source.channels !== 1 ? 'MATRIX needs a mono input.' : '',
    dataPanel: true,
    modules: [
      {...S.textFile('matrix', 'Input matrix (inmatrixfile, overlap 1–4 and square complex matrix entries from −1 to 1)', ''), modes: [2]},
      {use: 'specnuMatrixResult'}
    ],
    argv: ['analchans', 'winoverlap', '@module:matrix', 'cyclic'],
    outputPath: () => '/out.wav', outPattern: '^out\\.(wav|txt)$',
    check(s, ctx) {
      if (ctx.mode !== 2 && (s.analchans & (s.analchans - 1))) return 'FFT size must be a power of 2.';
      if (ctx.mode === 2) {
        const [overlap, ...values] = SPECNU_PLAIN.rows(ctx.command().tables['/matrix.txt']).flat();
        if (overlap === undefined) return 'No data in matrix file /matrix.txt.';
        if (!Number.isInteger(overlap) || overlap < 1 || overlap > 4) return 'Analysis overlap must be in the range 1–4.';
        if (values.some(v => !Number.isFinite(v) || v < -1 || v > 1)) return 'Matrix value out of range (−1 to 1).';
        const size = Math.sqrt(values.length / 2);
        if (!Number.isInteger(size) || size < 1 || (size & (size - 1))) return 'Matrix has invalid number of values.';
      }
      return '';
    },
    notes: [{id: 'SPECNU-005', text: 'standnew/unitary_matrix.c permits an FFT size of 2, despite the usage text saying 4. Mode 1 writes a sound and the native text matrix.'}]
  });
})();
