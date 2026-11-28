// ENVEL EXTRACT writes a binary envelope or a text breakpoint file.
(() => {
  const {define, window, reduce, output, envOut, textOut, envPattern, textPattern} = ENVEL;
  define('extract', {
    intro: 'Measure the peak envelope of the source over successive windows. Save the native binary envelope or time and gain breakpoints.',
    modes: [{label: 'Binary envelope'}, {label: 'Text breakpoints'}],
    params: [window(undefined, {init: d => Math.min(d * 1000, 50)}), reduce([2])],
    modules: [output('extract', mode => mode === 1, [2])],
    argv: ['window', 'reduce'],
    textResult: () => true,
    outputPath: mode => mode === 1 ? envOut() : textOut(),
    outPattern: mode => mode === 1 ? envPattern : textPattern,
    notes: [ENVEL_FAULTS.evl]
  });
})();
