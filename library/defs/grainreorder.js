// GRAIN REORDER · definition for cdp-lib
// CDP: grain reorder infile outfile code [-blen] [-lgate] [-hminhole] [-twinsize] [-x]
// code: letters for grains (a = 1st), the separator ':' (or '-') and a final letter: where the next pass of the pattern
// starts (ap_grain.c get_reorder_sequence). "adb:c" plays grains 1 4 2, then 3 6 4, 5 8 6 …
(function () {
  const G = window.GRAIN_COMMON;
  CDP.process({
    key: 'grainreorder', ...GRAIN_CMD('grain', 'reorder'), title: 'GRAIN REORDER', processId: 'cdp.grain.reorder',
    paths: G.paths('REORDER', 'grain reorder'), manual: 'grainreorder', dataPanel: true, timeline: G.timeline,
    intro: 'Plays the grains in a pattern given by a code: letters name grains (a = the first), and the letter after “:” is where the pattern starts again. The grain map labels each grain with its place(s) in the output, as the code predicts.',
    params: G.flags(),
    modules: [G.map({edit: 'code', label: 'Reorder code (code), for example adb:c', init: 'adb:c'})],
    argv: ['@module:grainMap', ...G.FLAG_ORDER],
    notes: [...G.NOTES,
      G.note('REORDER-001', 'Engine. CDP converts the letters of the pattern to grain numbers whether they are upper or lower case, but converts the final letter (after “:”) only when it is lower case. In the source an upper-case final letter would give a step of over 60 grains; on a 6-grain test sound the output was the same as with lower case, so the effect has not been heard. The page asks for a lower-case final letter.')]
  });
})();
