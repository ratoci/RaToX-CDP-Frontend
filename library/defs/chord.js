(function () {
  const {number, integer, option, text, tableArg, numberData, process} = SYNTH_FIELDS;
  const {channels, format, outputPath} = SYNTH_SETTINGS;
  const minHz = 1 / 7200, minMidi = 69 + 12 * Math.log2(minHz / 440), maxHz = 440 * 2 ** ((127 - 69) / 12);
  const modes = [{label: 'MIDI pitches'}, {label: 'Frequencies'}, {label: 'MIDI chord sequence'}];
  process('Chord', 'synth', 'chord', {
    modes, intro: 'Generate simultaneous sine tones from a list of pitches. In sequence mode, separate chords with a value below −99.',
    modules: [
      text('midi', 'datafile', 'MIDI pitches', 'MIDI equivalent of 1/7200 Hz to 127', '60 64 67\n', {modes: [1]}),
      text('hertz', 'datafile', 'Frequencies', '1/7200 Hz to MIDI 127 in Hz', '220 275 330\n', {modes: [2]}),
      text('chords', 'datafile', 'Chord sequence', 'MIDI equivalent of 1/7200 Hz to 127, below −99 separates chords', '60 64 67 -100 62 65 69\n', {modes: [3]})
    ],
    params: [SYNTH_SETTINGS.rateField('sr'), channels, number('dur', 'Output duration', [.04, 7200], 1, 's', {common: 'duration'}),
      number('amp', 'Output amplitude', [0, 1], .65, 'linear', option('-a', {common: 'gain'})),
      integer('tabsize', 'Wavetable size', [256, 4096], 4096, 'samples', option('-t', {note: 'rounded down to a multiple of 4'})), {...format, legacyField: '-f'}],
    argv: ['midi', 'hertz', 'chords'].map(tableArg).concat(['sr', 'chans', 'dur', 'amp', 'tabsize']),
    outputPath,
    check(state, ctx) {
      const values = numberData(ctx, ['midi', 'hertz', 'chords'][ctx.mode - 1]);
      const [lo, hi] = ctx.mode === 2 ? [minHz, maxHz] : [minMidi, 127];
      if (!values.length || values.some(v => !(v >= lo && v <= hi) && !(ctx.mode === 3 && v < -99))) return 'Enter pitches within the chosen datafile range.';
      if (ctx.mode === 3) {
        if (values[0] < -99 || values.at(-1) < -99 || values.some((v, i) => v < -99 && values[i - 1] < -99)) return 'Put at least one pitch in every chord.';
        const fault = CHORD_FAULTS.checkSequence(values);
        if (fault) return fault;
      }
      return SYNTH_FAULTS.check(state, state.dur);
    },
    notes: [
      {id: 'WAVE-001', text: 'CHORD shares the signed sample-count limit with WAVE.'},
      {id: 'CHORD-001', text: 'Mode 3 accepts a sequence of up to two MIDI chords with a separator below −99.'},
      {id: 'CHORD-002', text: 'When a mode 3 file contains more than two chords, CDP plays only the first and last. The editor blocks longer sequences before rendering.'}
    ]
  });
})();
