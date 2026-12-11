(() => {
  const S = SPECTRAL, P = SPECTRAL_PITCH;
  const result = S.result('Tuned analysis');
  const template = {
    ...S.textFile('pitch_template', 'Tuning (pitch_template, positive Hz below Nyquist in mode 1, equivalent MIDI values in mode 2)', '',
      (text, ctx) => {
        const values = P.parseList(text);
        return values.length && values.every(v => {
          const hz = ctx.mode === 1 ? v : 440 * 2 ** ((v - 69) / 12);
          return hz > 0 && hz < (ctx.source?.rate || 44100) / 2;
        }) ? '' : 'CDP: “outside frq range”. Enter pitches above 0 Hz and below Nyquist.';
      }),
    initFor: mode => mode === 1 ? '440\n' : '69\n',
    inline: text => /^-?\d+(?:\.\d+)?$/.test(text.trim()) ? text.trim() : null
  };
  P.process('tune', {
    ...result,
    intro:'Tune spectral frequencies to the harmonics of one or more template pitches.',
    modes:S.modes('Template in Hz','Template in MIDI'),
    params:P.tuneFlags, argv:['@module:pitch_template',...P.tuneArgs],
    modules:[...result.modules,template],
    notes:[{id:'PITCH-003',text:'TUNE and TUNEVARY initialise clarity to 1 in the engine. Their usage text says the default is 0.'}]
  });
})();
