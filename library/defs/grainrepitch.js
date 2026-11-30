// GRAIN REPITCH · definition for cdp-lib
// CDP: grain repitch mode infile outfile transpfile [-blen] [-lgate] [-hminhole] [-twinsize] [-x]
// transpfile: transpositions in semitones, separated by spaces or newlines, at most 4 octaves up or down (GR_MAX_TRANSPOS).
(function () {
  const G = window.GRAIN_COMMON;
  CDP.process({
    key: 'grainrepitch', ...GRAIN_CMD('grain', 'repitch'), title: 'GRAIN REPITCH', processId: 'cdp.grain.repitch',
    paths: G.paths('REPITCH', 'grain repitch'), manual: 'grainrepitch', dataPanel: true, timeline: G.timeline,
    intro: 'Transposes the grains by a list of semitone values. Mode 1 gives each grain the next value of the list (cycling); mode 2 plays every grain at every value of the list in turn.',
    modes: [{label: 'One transposition per grain, cycling through the list'}, {label: 'Each grain at every transposition'}],
    params: G.flags(),
    modules: [G.map({edit: 'values', file: '/transp.txt', label: 'transpfile: transpositions in semitones (−48 to 48)', init: '0 3 7 12', fields: [G.SEMITONES], allModes: [2]})],
    argv: ['@module:grainMap', ...G.FLAG_ORDER],
    notes: [...G.NOTES]
  });
})();
