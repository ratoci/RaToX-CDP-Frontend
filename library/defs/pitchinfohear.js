(() => {
  const {process, requirePitch, getpitch} = PITCHINFO;
  process('hear', {
    ...SPECTRAL.result('Test-tone analysis'),
    intro: 'Make a test-tone analysis that follows the detected pitch. ' + getpitch + ' Open the result in PVOC SYNTH to listen.',
    sourceCheck: requirePitch,
    params: [SPECTRAL.number('gain', 'Test-tone gain', [0.000002, 40], 1, '×', {flag: '-g', common: 'gain'})],
    argv: ['gain'],
    notes: [{id: 'PITCHINFO-002', text: 'The manual says HEAR refuses unpitched windows. The engine fills them with noise. It accepts a gain of 0.000002 to 40.'}]
  });
})();
