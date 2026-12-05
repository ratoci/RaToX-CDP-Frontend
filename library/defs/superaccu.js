(() => {
  const S = SPECTRAL;
  S.process('FOCUS', 'superaccu', 'superaccu', 'superaccu', {
    ...S.result('Superaccu analysis'),
    intro: "Sustain each band and optionally tune the start of each resonance.",
    params: [
      S.curve('decay', 'Decay factor', [0.00001, 0.9], 0.01, 'per second', {flag: '-d'}),
      S.curve('glis', 'Glissando rate', [(d, r, c, a) => -.0625 / S.hop(d, r, c, a), (d, r, c, a) => .0625 / S.hop(d, r, c, a)], 0, 'octaves/s', {rangeText: '±1/16 octave per analysis frame', flag: '-g'}),
      S.toggle('reassign', '-r', 'Reassign glissando to matching channels')],
    argv: ['@module:tuning', 'decay', 'glis', 'reassign'],
    modes: S.modes('Untuned', 'Tempered scale', 'Harmonic set', 'Harmonic field'),
    dataPanel: true, modules: [...S.result('Sustained analysis').modules,
      {...S.textFile('tuning', 'Tuning pitches (tuning, MIDI notes above 10 Hz and below two-thirds of Nyquist)', '45\n52\n57\n64\n69\n',
        (raw, ctx) => {
          const lines = raw.split(/\r?\n/).map(line => line.split(';')[0].trim()).filter(Boolean);
          if (lines.some(line => !/^-?(?:\d+(?:\.\d*)?|\.\d+)$/.test(line))) return 'Enter one MIDI pitch per line.';
          const values = lines.map(Number);
          return values.length && values.every(v => {
            const hz = 440 * 2 ** ((v - 69) / 12);
            return Number.isFinite(v) && hz > 10 && hz < ctx.rate / 3;
          }) ? '' : 'Enter MIDI pitches strictly between 10 Hz and two-thirds of Nyquist.';
        }), modes: [3, 4]}],
    notes: [{id: 'FOCUS-003', text: "The usage names 1 as the decay default. The executable sets a default of 0.01 and accepts at most 0.9. The control follows the executable. The tuning reader converts its inputs from MIDI to Hz. Enter one MIDI note per line because the engine allocates one slot per line."}]
  });
})();
