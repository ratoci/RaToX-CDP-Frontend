// ENVEL DBTOGAIN.
(() => {
  const {define, table, tableClock, textOutput, textOut, textPattern} = ENVEL;
  define('dbtogain', {
    input: 'none',
    intro: 'Convert a decibel envelope to time and gain pairs.',
    params: [table('shape', 'input breakpoint file', true)],
    timeline: tableClock,
    modules: [textOutput('dbtogain')],
    textResult: () => true, outputPath: textOut, outPattern: textPattern,
    argv: ['shape', '@out']
  });
})();
