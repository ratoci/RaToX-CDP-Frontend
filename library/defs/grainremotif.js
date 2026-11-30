// GRAIN REMOTIF · definition for cdp-lib
// CDP: grain remotif mode infile outfile transpmultfile [-blen] [-lgate] [-hminhole] [-twinsize] [-x]
// transpmultfile: pairs "transposition multiplier": semitones (±48) and onset-to-onset time multiplier (0.001–1000).
(function () {
  const G = window.GRAIN_COMMON;
  CDP.process({
    key: 'grainremotif', ...GRAIN_CMD('grain', 'remotif'), title: 'GRAIN REMOTIF', processId: 'cdp.grain.remotif',
    paths: G.paths('REMOTIF', 'grain remotif'), manual: 'grainremotif', dataPanel: true, timeline: G.timeline,
    intro: 'Transposes the grains and changes the time to the next onset, from a list of pairs. Mode 1 gives each grain the next pair (cycling); mode 2 plays every grain once for each pair. Choose which value the grain lane edits.',
    modes: [{label: 'One pair per grain, cycling through the list'}, {label: 'Each grain with every pair'}],
    params: G.flags(),
    modules: [G.map({edit: 'pairs', file: '/transpmult.txt', label: 'transpmultfile: one pair per line, “semitones multiplier”', init: '0 1\n2 0.8\n4 0.6\n2 0.8', fields: [G.SEMITONES, G.MULTIPLIER], allModes: [2]})],
    argv: ['@module:grainMap', ...G.FLAG_ORDER],
    notes: [...G.NOTES]
  });
})();
