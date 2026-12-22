PVOC_FIELDS.process('pvoc', 'synth', 'pvocsynth', {
  sourceFile: CDP.analysisSource.wav,
  intro: 'Resynthesize a mono WAV from a standard CDP .ana or PVOC-EX .pvx analysis file.',
  params: [],
  argv: [],
  // PVOC-004: -f selects a writable output format for PVOC-EX with float source samples.
  transformCommand: (cmd, ctx) => ctx.source?.ext === 'pvx'
    ? {...cmd, argv: cmd.argv.map(arg => arg === '/out.wav' ? '-f/out.wav' : arg)} : cmd,
  notes: [
    {id: 'PVOC-003', text: 'Use an amplitude/frequency file from PVOC ANAL mode 1. Modes 2 and 3 carry one value per analysis bin and cannot serve as normal resynthesis input.'},
    {id: 'PVOC-004', text: 'CDP can fail to create the default WAV for PVOC-EX files that record a float source, including analysis written by BLUR. With .pvx input, the page asks CDP for a 32-bit float WAV (-f).'}
  ]
});
