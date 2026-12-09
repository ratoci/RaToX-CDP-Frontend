(() => {
  const {process, getpitch} = PITCHINFO;
  process('convert', {
    intro: 'Write a breakpoint text file from binary pitch or transposition data. ' + getpitch +
      ' For transposition ratios, load binary data from REPITCH COMBINE.',
    textResult: true, resultTitle: 'Breakpoint text', outputPath: () => '/out.txt', outPattern: '^out\\.txt$',
    params: [SPECTRAL.number('I', 'Acceptable pitch error', [0.00002, 12], 0.25, 'semitones', {flag: '-d'})],
    argv: ['I'],
    check: (_state, ctx) => !ctx.source.transposition && ctx.source.negative
      ? 'CDP: “Input file contains unpitched windows: cannot proceed.” REPITCH INTERP can fill those windows.' : '',
    modules: [{use: 'textResult', label: 'Time and value pairs', name: 'pitchinfo-convert.txt'}],
    notes: [{id: 'PITCHINFO-001', text: 'CONVERT also reads binary transposition data and writes time/ratio pairs. The -d range is 0.00002 to 12 semitones.'}]
  });
})();
