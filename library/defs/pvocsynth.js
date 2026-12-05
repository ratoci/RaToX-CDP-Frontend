PVOC_FIELDS.process('pvoc', 'synth', 'pvocsynth', {
  sourceFile: CDP.analysisSource,
  intro: 'Resynthesize a mono WAV from a standard CDP .ana or PVOC-EX .pvx analysis file.',
  params: [],
  argv: [],
  notes: [{id: 'PVOC-003', text: 'Use an amplitude/frequency file from PVOC ANAL mode 1. Modes 2 and 3 carry one value per analysis bin and cannot serve as normal resynthesis input.'}]
});
