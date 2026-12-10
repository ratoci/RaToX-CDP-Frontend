(() => {
  const S = SPECTRAL;
  S.process('FORMANTS', 'formantsgetsee', 'formants', 'getsee', {
    ...FORMANTS.display('formants-getsee'),
    intro: 'Extract a spectral envelope from the analysis and display the pseudo-WAV that CDP writes.',
    params: [...S.formants, S.toggle('semitones', '-s', 'Display semitone bands')],
    argv: ['@out', ...S.formantArgs, 'semitones'],
    notes: [FORMANTS.quickNote,
      {id: 'FORMANTS-002', text: 'The stock engine can reject semitone display (-s) with “Invalid formant_cnt: get_formant_sample_points()”. The equal-Hz display uses the same extracted envelope.'}]
  });
})();
