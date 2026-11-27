(function () {
  const {number, integer, toggle, option, text, tableArg, rowsIn, process} = SYNTH_FIELDS;
  process('Multisynth', 'multisynth', 'synth', {
    intro: 'Synthesize the built-in instruments from a score. Enter one instrument per line, followed by onset, MIDI pitch, level and duration for each note.',
    modules: [text('score', 'score', 'Instrument score', 'onset and duration in thirds of a semiquaver, MIDI pitch, level above 0 to 1, duration multiple of 3 or 4',
      'flute 0 60 0.8 24 24 64 0.8 24\n')],
    params: [number('MM', 'Tempo', [30, 500], 120, 'BPM'),
      number('jitter', 'Onset jitter', [0, 20], 0, 'ms', option('-j')),
      integer('ochans', 'Output channels', [2, 8], 2, '', option('-o', {common: 'channels'})),
      toggle('bounded', '-b', 'Bounded speaker array')],
    argv: [tableArg('score'), 'MM', 'jitter', 'ochans', 'bounded'],
    check: (_s, ctx) => rowsIn(ctx, 'score').length ? '' : 'Enter an instrument score.',
    notes: [{id: 'MULTISYNTH-001', text: 'The engine always renders at 44.1 kHz. Instrument notes and timing jitter can depend on the engine’s random state.'}]
  });
})();
