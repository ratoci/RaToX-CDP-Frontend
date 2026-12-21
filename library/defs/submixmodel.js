// MIX_MODEL: ap_mix.c mixmodel_consistency, setupmix.c mix_model.
(function () {
  const S = window.SUBMIX_COMMON, R = window.SUBMIX_REWRITE;
  CDP.process(R.page('MODEL', {
    intro: 'Replace the sounds of a mixfile without changing its timing, levels or pans. Queue exactly one replacement per active sound line, in file order. The line table shows which replacement is assigned to each line.',
    modules: R.modules({extraSounds: 'model'}),
    params: [],
    argv: ['@module:maquette', '@module:maquette:extras', '@out'],
    notes: [
      S.note('Native replacement', 'CDP substitutes the first word of each active mixfile line. Each replacement must have the same channel count as its original line (1 or 2); repeated names are allowed. Entry times, channel counts, and written level and pan words are preserved. Different sound durations may change the resulting mix length.'),
      S.note('SUBMIX-012', 'Message fault (ap_mix.c mixmodel_consistency): CDP prints the word-store index rather than the line number on a channel mismatch. In a mixfile with three lines of 5, 5 and 7 words, a mismatch on line 3 is reported as line 19. The page checks the actual active line and reports its correct index before rendering.'),
      S.note('Output compatibility', 'CDP accepts replacement sounds with differing sample rates; the output maquette warns if the resulting mixfile references different rates. Comments and muted lines do not count as lines for replacement and are omitted from the result.')
    ]
  }));
})();
