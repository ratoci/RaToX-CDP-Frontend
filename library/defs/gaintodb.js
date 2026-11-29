// ENVEL GAINTODB.
(() => {
  const {define, table, tableClock, textOutput, textOut, textPattern} = ENVEL;
  define('gaintodb', {
    input: 'none',
    intro: 'Convert a gain envelope to time and decibel pairs.',
    params: [table('shape', 'input breakpoint file', false)],
    timeline: tableClock,
    modules: [textOutput('gaintodb')],
    textResult: () => true, outputPath: textOut, outPattern: textPattern,
    argv: ['shape', '@out']
  });
})();
