(function () {
  const {text, tableArg, numberData, rowsIn, process} = SYNTH_FIELDS;
  process('Newscales', 'newscales', '', {
    intro: 'Generate one WAV per frequency and duration pair. A single spectrum can be shared, or you can supply one row of partials per note.',
    modules: [
      text('notes', 'datafile', 'Note list', 'frequency above 5 Hz and duration above 0.03 to 3600 s per pair', '220 0.3\n330 0.4\n'),
      text('spectra', 'spectrumfile', 'Spectra', 'partial ≥ 1 and level above 0 to 1 per pair, one row or one per note', '1 1 2 .4 3 .2\n'),
      {use: 'numberedWavs', label: 'Note result'}
    ],
    params: [SYNTH_SETTINGS.rateField('srate')],
    argv: [tableArg('notes'), tableArg('spectra'), 'sr'],
    outputPath: () => 'note', outPattern: '^note[0-9]+\\.wav$',
    check(_s, ctx) {
      const notes = numberData(ctx, 'notes'), spectra = rowsIn(ctx, 'spectra');
      if (!notes.length || notes.length % 2 || notes.some((v, i) => !Number.isFinite(v) || (i % 2 ? v <= .03 || v > 3600 : v <= 5))) {
        return 'Enter frequency and duration pairs, each frequency above 5 Hz and each duration above 0.03 s and at most 3600 s.';
      }
      if (notes.length / 2 > 1000) return 'CDP fault NEWSCALES-002: at most 1000 numbered files fit the native filename buffer.';
      if (spectra.length !== 1 && spectra.length !== notes.length / 2) return 'Enter one shared spectrum or one spectrum per note.';
      return '';
    },
    notes: [{id: 'NEWSCALES-001', text: 'The note list contains frequency and duration, although the usage text says frequency and amplitude.'},
      {id: 'NEWSCALES-002', text: 'The native filename suffix has room for at most three digits. The editor limits the score to 1000 note files.'}]
  });
})();
