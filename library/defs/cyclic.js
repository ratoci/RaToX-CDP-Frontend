// ENVEL CYCLIC creates a binary envelope containing repetitions of one cell.
(() => {
  const {define, number, curve, window, table, output, envOut, envPattern, tableClock} = ENVEL;
  define('cyclic', {
    input: 'none',
    intro: 'Create a repeated envelope with rising, falling, troughed or user-defined cells.',
    modes: ['Rising', 'Falling', 'Falls then rises', 'User-defined cell'].map(label => ({label})),
    timeline: {...tableClock, native: 'total-dur', desc: 'Output duration', unit: 's', range: [.0105, 32767], commonDuration: true, label: () => 'Output duration (total-dur, 0.0105 to 32767 s)'},
    params: [
      window(10000),
      curve('cell', 'cell-dur', 'Cell duration', [.0105, 32767], .2, {unit: 's', group: 'Cell timing'}),
      number('phase', 'phase', 'Initial cell phase', [0, 1], 0),
      curve('trough', 'trough', 'Minimum cell level', [0, 1], .2, {modes: [1, 2, 3], group: 'Cell level'}),
      number('exponent', 'env-exp', 'Cell exponent', [.01, 100], 1, {modes: [1, 2, 3]}),
      table('shape', 'userenv', false, {modes: [4], group: 'Cell shape', initialPoints: d => [[0, 0], [.25 * d, 1], [d, 0]]})
    ],
    modules: [output('cyclic', () => true)],
    argv: mode => ['@out', ...(mode === 4 ? ['shape'] : []), 'window', '@duration', 'cell', 'phase', 'trough', 'exponent'],
    // CDP needs more than two envelope windows in the output and in each cell.
    curveCheck({lowest, duration, ctx}) {
      const frames = ctx.state.window * .001;
      return duration <= frames * 2 || lowest('cell') <= frames * 2 ? 'Output and cell durations need more than two envelope windows.' : '';
    },
    textResult: () => true, outputPath: envOut, outPattern: envPattern
  });
})();
