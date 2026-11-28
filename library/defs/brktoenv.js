// ENVEL BRKTOENV.
(() => {
  const {define, table, tableClock, window, output, envOut, envPattern, tableDuration} = ENVEL;
  define('brktoenv', {
    input: 'none',
    intro: 'Sample the gain breakpoints into a native binary envelope with a fixed window length.',
    params: [table('shape', 'input breakpoint file', false), window(Infinity, {rangeText: '5 ms to last breakpoint time'})],
    timeline: tableClock,
    modules: [output('brktoenv', () => true)],
    textResult: () => true, outputPath: envOut, outPattern: envPattern,
    argv: ['shape', '@out', 'window'],
    check: (s, c) => s.window > tableDuration(c, 'shape') * 1000 ? 'The envelope window must fit within the input envelope.' : '',
    notes: [ENVEL_FAULTS.evl]
  });
})();
