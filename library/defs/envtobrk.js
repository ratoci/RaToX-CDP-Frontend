// ENVEL ENVTOBRK.
(() => {
  const {define, input, reduce, textOutput, textOut, textPattern} = ENVEL;
  define('envtobrk', {
    input: 'none',
    intro: 'Convert the binary envelope to time and gain pairs. Set the breakpoint reduction tolerance to control the amount of data.',
    params: [reduce()],
    modules: [input('binary envelope'), textOutput('envtobrk')],
    textResult: () => true, outputPath: textOut, outPattern: textPattern,
    argv: ['reduce']
  });
})();
