// ENVEL ENVTODB.
(() => {
  const {define, input, reduce, textOutput, textOut, textPattern} = ENVEL;
  define('envtodb', {
    input: 'none',
    intro: 'Convert the binary envelope to time and decibel pairs, with optional breakpoint reduction.',
    params: [reduce()],
    modules: [input('binary envelope'), textOutput('envtodb')],
    textResult: () => true, outputPath: textOut, outPattern: textPattern,
    argv: ['reduce']
  });
})();
