// GRAIN RERHYTHM · definition for cdp-lib
// CDP: grain rerhythm mode infile outfile multfile [-blen] [-lgate] [-hminhole] [-twinsize] [-x]
// multfile: multipliers of the time from one grain onset to the next, 0.001–1000 (GR_MIN_TSTRETCH, GR_MAX_TSTRETCH).
(function () {
  const G = window.GRAIN_COMMON;
  CDP.process({
    key: 'grainrerhythm', ...GRAIN_CMD('grain', 'rerhythm'), title: 'GRAIN RERHYTHM', processId: 'cdp.grain.rerhythm',
    paths: G.paths('RERHYTHM', 'grain rerhythm'), manual: 'grainrerhythm', dataPanel: true, timeline: G.timeline,
    intro: 'Changes the time from each grain onset to the next by a list of multipliers; the grains themselves are not stretched. Mode 1 gives each grain the next multiplier (cycling); mode 2 plays every grain once for each multiplier. A gap below 0.032 s is set to 0.032 s.',
    modes: [{label: 'One multiplier per grain, cycling through the list'}, {label: 'Each grain at every multiplier'}],
    params: G.flags(),
    modules: [G.map({edit: 'values', file: '/mult.txt', label: 'multfile: time multipliers (0.001–1000)', init: '1 0.5 0.5 2', fields: [G.MULTIPLIER], allModes: [2]})],
    argv: ['@module:grainMap', ...G.FLAG_ORDER],
    notes: [...G.NOTES]
  });
})();
