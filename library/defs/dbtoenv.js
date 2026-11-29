// ENVEL DBTOENV.
(() => {
  const {define, table, tableClock, window, output, envOut, envPattern, tableDuration} = ENVEL;
  define('dbtoenv', {
    input: 'none',
    intro: 'Convert decibel breakpoints to gain and sample them into a native binary envelope.',
    params: [table('shape', 'input breakpoint file', true), window(Infinity, {rangeText: '5 ms to last breakpoint time'})],
    timeline: tableClock,
    modules: [output('dbtoenv', () => true)],
    textResult: () => true, outputPath: envOut, outPattern: envPattern,
    argv: ['shape', '@out', 'window'],
    check: (s, c) => s.window > tableDuration(c, 'shape') * 1000 ? 'The envelope window must fit within the input envelope.' : '',
    notes: [ENVEL_FAULTS.evl]
  });
})();
